import { Readable } from "node:stream";
import {
  createFeedbackRequests,
  sendFeedbackRequests,
  savePartialFeedback,
  saveCompleteFeedback,
  createViewLink,
} from "./index.ts";
import { CreateFeedbackRequests } from "./templates/createFeedbackRequests.tsx";
import { FeedbackAlreadyCompleted } from "./templates/feedbackAlreadyCompleted.ts";
import { FeedbackCompleted } from "./templates/feedbackCompleted.ts";
import { FeedbackForm } from "./templates/feedbackForm.tsx";
import { FeedbackRequestList } from "./templates/feedbackRequestList.tsx";
import { FeedbackView } from "./templates/feedbackView.tsx";
import { getActivePersons, getInterests, getPerson } from "../lwdata/index.ts";
import { Layout } from "../templates/layout.tsx";
import { LoggedInLayout } from "../templates/loggedInLayout.tsx";
import { Hono } from "hono";
import { defineHandler } from "hono/handler";
import z from "zod";
import { getLanguage } from "../i18n.ts";
import {
  isCompleted,
  isFailed,
  isNew,
  isPartial,
  isSent,
  stringToNumber,
} from "./schema.ts";
import { formDataToRecord } from "../handlerUtils.ts";
import { currentUser, needsAuth } from "../auth.ts";
import { config } from "../config.ts";
import { html } from "hono/html";
import { getFeedbackRequest, getFeedbackRequests } from "./persistence.ts";

const app = new Hono();
export const feedbackHandlers = app;

app.get(
  "/request",
  defineHandler({
    query: z.strictObject({
      orderBy: z.string().default("autorisiert_datum"),
      order: z.enum(["asc", "desc"]).default("asc"),
      page: stringToNumber.default(1),
      pageSize: stringToNumber.default(30),
    }),
  })(needsAuth(), async function (c, { query }) {
    const mps = await getActivePersons({
      // @ts-expect-error FIXME
      orderBy: { name: query.orderBy, order: query.order },
      page: { size: query.pageSize, num: query.page },
    });
    return c.render(
      LoggedInLayout({
        language: getLanguage(c),
        children: CreateFeedbackRequests({
          mps,
          action: `/${c.get("language")}/feedback/createRequests`,
          feedbackRecipient: config().feedback_recipient,
          url: new URL(c.req.url),
        }),
      }),
    );
  }),
);

app.post(
  "/createRequests",
  defineHandler(needsAuth(), async function (c) {
    const user = await currentUser(c);
    const feedbackRequests = await createFeedbackRequests(
      formDataToRecord(await c.req.formData()),
    );
    // FIXME
    const deadline = new Date("2027-06-30T17:00:00");
    await sendFeedbackRequests(user, deadline, feedbackRequests);
    return c.redirect(`/${c.get("language")}/feedback`);
  }),
);

app.get(
  "/:requestId/form",
  defineHandler({ param: z.object({ requestId: z.string() }) })(async function (
    c,
    { param },
  ) {
    const feedbackRequest = await getFeedbackRequest(param.requestId);
    if (!feedbackRequest) {
      return c.notFound();
    }

    if (isCompleted(feedbackRequest)) {
      return c.render(
        Layout({
          lang: getLanguage(c),
          contentChildren: FeedbackAlreadyCompleted(),
        }),
      );
    } else if (isNew(feedbackRequest) || isFailed(feedbackRequest)) {
      return c.status(403);
    } else if (isSent(feedbackRequest) || isPartial(feedbackRequest)) {
      const interests = await getInterests(feedbackRequest.data.personId);
      const person = await getPerson(
        feedbackRequest.data.personId,
        feedbackRequest.data.personType,
      );
      return c.render(
        Layout({
          lang: getLanguage(c),
          contentChildren: FeedbackForm({
            request: feedbackRequest,
            interests,
            saveAction: `/${getLanguage(c)}/feedback/${param.requestId}/save`,
            completeAction: `/${getLanguage(c)}/feedback/${param.requestId}/complete`,
            person,
          }),
        }),
      );
    }

    // happy to make this less contrived but early-returning does not narrow the type in this case. because of the generic container?
    throw new Error("programmer error");
  }),
);

app.get(
  "/:requestId/view",
  defineHandler({ param: z.object({ requestId: z.string() }) })(
    needsAuth(),
    async function (c, { param }) {
      const feedbackRequest = await getFeedbackRequest(param.requestId);
      if (!feedbackRequest) {
        return c.notFound();
      }
      if (isNew(feedbackRequest) || isFailed(feedbackRequest)) {
        return c.render(
          LoggedInLayout({
            language: getLanguage(c),
            // TODO
            children: html`<p>failed or new request</p>`,
          }),
        );
      } else if (
        isSent(feedbackRequest) ||
        isPartial(feedbackRequest) ||
        isCompleted(feedbackRequest)
      ) {
        const person = await getPerson(
          feedbackRequest.data.personId,
          feedbackRequest.data.personType,
        );
        const interests = await getInterests(feedbackRequest.data.personId);
        return c.render(
          LoggedInLayout({
            language: getLanguage(c),
            children: FeedbackView({
              request: feedbackRequest,
              interests,
              person,
            }),
          }),
        );
      }

      // happy to make this less contrived but early-returning does not narrow the type in this case. because of the generic container?
      throw new Error("programmer error");
    },
  ),
);

app.post(
  "/:requestId/save",
  defineHandler({ param: z.object({ requestId: z.string() }) })(async function (
    c,
    { param },
  ) {
    try {
      const feedbackRequest = await getFeedbackRequest(param.requestId);
      if (!feedbackRequest) {
        return c.notFound();
      }
      await savePartialFeedback(
        feedbackRequest,
        formDataToRecord(await c.req.formData()),
      );
      return c.redirect(
        `/${getLanguage(c)}/feedback/${c.req.param().requestId}/form`,
      );
    } catch (error) {
      console.error(error);
      return c.status(500);
    }
  }),
);

app.post(
  "/:requestId/complete",
  defineHandler({ param: z.object({ requestId: z.string() }) })(async function (
    c,
    { param },
  ) {
    try {
      const feedbackRequest = await getFeedbackRequest(param.requestId);
      if (!feedbackRequest) {
        return c.notFound();
      }
      await saveCompleteFeedback(
        feedbackRequest,
        formDataToRecord(await c.req.formData()),
      );
      return c.render(
        Layout({
          lang: getLanguage(c),
          contentChildren: FeedbackCompleted(),
        }),
      );
    } catch (error) {
      console.error(error);
      return c.status(500);
    }
  }),
);

app.get(
  "/",
  defineHandler(needsAuth(), async function (c) {
    const feedbackRequests = await Readable.from(await getFeedbackRequests())
      .map(
        async ({ data: request }) => {
          const person = await getPerson(request.personId, request.personType);
          return { request, viewLink: createViewLink(request), person };
        },
        { concurrency: 2 },
      )
      .toArray();

    return c.render(
      LoggedInLayout({
        language: getLanguage(c),
        children: FeedbackRequestList({
          createRequestLink: `/${c.get("language")}/feedback/request`,
          feedbackRequests,
        }),
      }),
    );
  }),
);
