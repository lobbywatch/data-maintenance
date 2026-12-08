#!/bin/sh
set -o errexit
npm run fmt:check
npm run tc
npm run test:unit

