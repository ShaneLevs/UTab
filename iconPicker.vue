<template>
  <div class="icon-picker">
    <!-- 选择按钮 -->
    <div class="icon-buttons-container">
      <button
        class="icon-picker-btn"
        @click="isDialogVisible = true"
        type="button"
      >
        <img v-if="pickedIconSVG" :src="getSvgDataUrl(pickedIconSVG)" class="icon-svg-preview" />
        <span v-else class="default-icon">+</span>
      </button>
      <button
        v-if="pickedIconSVG"
        type="button"
        @click="clearIcon"
        class="clear-icon-btn"
      >
        ×
      </button>
    </div>
    <t-dialog
      v-model:visible="isDialogVisible"
      :cancelBtn="null"
      :confirmBtn="null"
      width="80%"
    >
      <template #header>
        <t-input
          v-model="searchKeyword"
          @enter="handleSearch"
          placeholder="输入关键词回车搜索图标..."
        ></t-input>
      </template>
      <template #body>
        <div class="icons-container">
          <div v-if="isLoading" class="loading">加载中...</div>
          <div v-if="errorMsg" class="error-message">{{ errorMsg }}</div>
          <div v-if="!isLoading && icons.length === 0" class="no-result">
            未搜索到图标
          </div>
          <div class="icons-grid" v-if="!isLoading">
            <div
              class="icon-item"
              v-for="icon in icons"
              :key="icon.id"
              @click="selectIcon(icon)"
            >
              <img :src="getSvgDataUrl(icon.show_svg)" class="icon-svg" />
              <div class="icon-name">{{ icon.name }}</div>
            </div>
          </div>
        </div>
        <div v-if="totalPages > 1">
          <t-pagination
            v-model:current="currentPage"
            v-model:pageSize="pageSize"
            :total="totalCount"
            showPageNumber
            :showPageSize="false"
            @current-change="changePage"
          >
            <template #totalContent> 第 {{ currentPage }} 页 </template>
          </t-pagination>
        </div>
      </template>
    </t-dialog>
  </div>
</template>

<script lang="ts" setup>
import { ref, watch } from "vue";
import { getSvgDataUrl } from "@/utils/svg";
import { useTracking } from "@/composables/useTracking";

const { track } = useTracking();

// Props
const props = defineProps<{
  modelValue?: string;
}>();

// Emits
const emit = defineEmits<{
  (e: "update:modelValue", value: string): void;
}>();

// 响应式状态
const pickedIconSVG = ref(props.modelValue || "");

// 监听modelValue变化
watch(
  () => props.modelValue,
  (newValue) => {
    pickedIconSVG.value = newValue || "";
  },
);

// 监听pickedIconSVG变化并emit
watch(pickedIconSVG, (newValue) => {
  emit("update:modelValue", newValue);
});
const isDialogVisible = ref(false);
const searchKeyword = ref("");
const icons = ref([]);
const currentPage = ref(1);
const totalCount = ref(0);
const totalPages = ref(1);
const isLoading = ref(false);
const errorMsg = ref("");
const pageSize = ref(15);

// 默认图标 (+号)
const defaultIcon =
  ref(`<svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
  <path d="M12 5V19" stroke="#636363" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
  <path d="M5 12H19" stroke="#636363" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
</svg>`);

const searchIcons = () => {
  track("搜索图标")
  if (!searchKeyword.value.trim()) return;
  isLoading.value = true;
  errorMsg.value = "";
  window.preload.iconPick
    .searchIconfont(searchKeyword.value.trim(), currentPage.value)
    .then((response) => {
      if (response.code === 200) {
        icons.value = (response.data.icons || []).map((icon) => ({
          ...icon,
          show_svg: icon.show_svg.replace(/width: [^;]+;height: [^;]+;/g, ""),
        }));
        totalCount.value = response.data.count || 0;
        totalPages.value = Math.max(
          1,
          Math.ceil(totalCount.value / pageSize.value),
        );
      } else {
        errorMsg.value = "获取图标失败，请在评论区向开发者反馈";
      }
    })
    .catch((error) => {
      errorMsg.value = "获取图标失败，请在评论区向开发者反馈";
    })
    .finally(() => {
      isLoading.value = false;
    });
};

// 处理搜索
function handleSearch() {
  if (searchKeyword.value.trim()) {
    currentPage.value = 1; // 重置到第一页
    // 初始化调用或根据需要触发
    searchIcons();
  }
}

function clearIcon() {
  pickedIconSVG.value = "";
}

// 切换页码
function changePage(index, pageInfo) {
  // 防止重复请求和无效操作
  if (!isLoading.value && index >= 1 && index <= totalPages.value) {
    currentPage.value = index;
    searchIcons();
  }
}

// 选择图标
function selectIcon(icon: any) {
  pickedIconSVG.value = icon.show_svg;
  isDialogVisible.value = false;
}

</script>

<style scoped>
.icon-buttons-container {
  display: flex;
  align-items: center;
  gap: 10px; /* 按钮之间的间距 */
}

.clear-icon-btn {
  background-color: transparent;
  color: red;
  font-size: 16px;
}

.icon-picker-btn {
  width: 40px;
  height: 40px;
  border: 2px dashed #ccc;
  border-radius: 8px;
  background: transparent;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.2s;
}

.icon-picker-btn:hover {
  border-color: #666;
}

.icons-container {
  margin: 20px 0;
  flex-grow: 1; /* 填充可用空间 */
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  align-items: stretch;
  justify-content: flex-start;
  padding: 0 20px;
  padding-bottom: 10px; /* 底部留出一些空间 */
}

.loading,
.no-result,
.error-message {
  color: #666;
  text-align: center;
  margin-top: 20px;
}

.error-message {
  color: #ff4d4f;
  font-size: 14px;
  padding: 0;
}

.icons-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(80px, 1fr));
  gap: 15px;
  width: 100%;
  justify-content: center;
  padding: 0;
}

.icon-item {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: space-between;
  cursor: pointer;
  padding: 10px;
  border-radius: 8px;
  border: 1px solid #eee;
  transition: all 0.2s;
  min-height: 80px;
  max-height: 100px;
  box-sizing: border-box;
}

.icon-item:hover {
  background: #f5f5f5;
}

.icon-svg {
  width: 40px;
  height: 40px;
  margin-bottom: 5px;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  flex-grow: 0;
  object-fit: contain;
}

.icon-svg-preview {
  width: 24px;
  height: 24px;
  object-fit: contain;
}

.default-icon {
  font-size: 20px;
  color: #636363;
}

.icon-svg svg {
  width: 100%;
  height: 100%;
}

.icon-name {
  font-size: 12px;
  color: #666;
  text-align: center;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  width: 100%;
}
</style>
