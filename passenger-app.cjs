#!/usr/local/bin/node
import('/usr/home/kraczo/deployments/zreki-staging/app.mjs').catch((error) => {
  console.error(error);
  process.exit(1);
});
