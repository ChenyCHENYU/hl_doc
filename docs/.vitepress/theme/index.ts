import DefaultTheme from "vitepress/theme-without-fonts";
import type { Theme } from "vitepress";
import { defineAsyncComponent } from "vue";
import Layout from "./Layout.vue";
import NotFound from "./components/NotFound.vue";
import "./custom.css";
import "./field.css";
import "./reading.css";
import TopicHeader from "./components/TopicHeader.vue";
import TermDefs from "./components/TermDefs.vue";
import AuthorCard from "./components/AuthorCard.vue";
import PortalSearch from "./components/PortalSearch.vue";

export default {
  extends: DefaultTheme,
  Layout,
  NotFound,
  enhanceApp: ({ app }) => {
    app.component("ItemTable", defineAsyncComponent(() => import("./components/ItemTable.vue")));
    app.component("HeroWall", defineAsyncComponent(() => import("./components/HeroWall.vue")));
    app.component("AdvChart", defineAsyncComponent(() => import("./components/AdvChart.vue")));
    app.component("TowerTable", defineAsyncComponent(() => import("./components/TowerTable.vue")));
    app.component("TopicRelated", defineAsyncComponent(() => import("./components/TopicRelated.vue")));
    app.component("TopicHeader", TopicHeader);
    app.component("TermDefs", TermDefs);
    app.component("HelpCards", defineAsyncComponent(() => import("./components/HelpCards.vue")));
    app.component("MuseumHall", defineAsyncComponent(() => import("./components/MuseumHall.vue")));
    app.component("ForgeGuide", defineAsyncComponent(() => import("./components/ForgeGuide.vue")));
    app.component("PortalSearch", PortalSearch);
    app.component("CommentBox", defineAsyncComponent(() => import("./components/CommentBox.vue")));
    app.component("AuthorCard", AuthorCard);
  },
} satisfies Theme;
