export function formDataToRecord(formData: FormData): Record<string, unknown> {
  return Object.fromEntries(
    formData
      .keys()
      .map((key) => {
        const values = formData.getAll(key);
        if (values.length === 1) {
          return [key, values[0]];
        } else {
          return [key, values];
        }
      })
      .toArray(),
  );
}
