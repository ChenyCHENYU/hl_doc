---
title: 商人主页
aside: false
search: false
prev: false
next: false
---

<script setup>
import { useData } from "vitepress";
import MerchantProfile from "../../.vitepress/theme/components/MerchantProfile.vue";
const { params } = useData();
</script>

<MerchantProfile :key="params.id" :id="params.id" />
