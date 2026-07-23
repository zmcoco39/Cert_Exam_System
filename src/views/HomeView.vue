<script setup lang="ts">
import { RouterLink } from 'vue-router'
</script>

<template>
  <div class="home">
    <h1>Cert Exam System</h1>
    <p>Welcome to the certification exam system.</p>
    <el-button type="primary" size="large">
      <RouterLink to="/exam" style="color: inherit; text-decoration: none;">
        开始考试
      </RouterLink>
    </el-button>
  </div>
</template>

<style scoped>
.home {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  height: 100vh;
  text-align: center;
}
</style>
