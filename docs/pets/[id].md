---
title: 宠物详情
---

<script setup>
import { useData } from "vitepress";
import PetDetail from "../.vitepress/theme/components/PetDetail.vue";
const { params } = useData();
</script>

<PetDetail :id="params.id" />
