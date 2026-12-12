---
title: 寄售与商人名录
description: 按区服与专长找商人，浏览个人主页、代表记录和寄售物品。
aside: false
---

<script setup>
import MarketDirectory from "../.vitepress/theme/components/MarketDirectory.vue";
import CommunitySubmission from "../.vitepress/theme/components/CommunitySubmission.vue";
</script>

# 寄售与商人名录

<MarketDirectory />

## 寄售与入驻

<CommunitySubmission :kinds="['merchant', 'listing']" />
