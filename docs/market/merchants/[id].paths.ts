import { directory } from "../../.vitepress/data/directory.ts";

export default {
  paths: () => directory.merchants.map(({ id }) => ({ params: { id } })),
};
