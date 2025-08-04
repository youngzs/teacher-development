<template>
  <div class="placeholder-page">
    <div class="content-card">
      <el-result
        icon="warning"
        title="页面开发中"
        sub-title="该页面正在开发中，敬请期待！"
      >
        <template #extra>
          <el-button type="primary" @click="$router.go(-1)">返回上一页</el-button>
        </template>
      </el-result>
    </div>
  </div>
</template>

<script setup>
// 占位符页面组件
</script>

<style scoped>
.placeholder-page {
  padding: 40px 20px;
}

.content-card {
  background: white;
  border-radius: 12px;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.1);
  padding: 40px;
  text-align: center;
}
</style>