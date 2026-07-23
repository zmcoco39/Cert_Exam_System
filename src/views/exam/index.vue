<template>
  <div class="exam-wrapper">
    <!-- 顶部标题栏：考试标题 + 倒计时 -->
    <header class="exam-header">
      <div class="header-left">
        <el-icon :size="24" color="#409EFF"><Monitor /></el-icon>
        <!-- <h1 class="exam-title">在线考试系统</h1> -->
      </div>
      <div class="header-center">
        <span class="progress-text">第 {{ currentIndex + 1 }} 题 / 共 {{ examQuestions.length }} 题</span>
      </div>
      <div class="header-right">
        <el-tag :type="timerType" size="large" effect="dark" class="timer-tag">
          <el-icon><Clock /></el-icon>
          <span class="timer-text">{{ formattedTime }}</span>
        </el-tag>
      </div>
    </header>

    <!-- 主体内容区 -->
    <div class="exam-body">
      <!-- 左侧：题目展示区 -->
      <main class="question-area">
        <!-- 题目内容 -->
        <div v-if="currentQuestion" class="question-card" v-loading="!currentQuestion">
          <div class="question-header">
            <el-tag :type="getQuestionTypeTag(currentQuestion.type)" size="small">
              {{ getQuestionTypeLabel(currentQuestion.type) }}
            </el-tag>
            <span class="question-number">题目 {{ currentIndex + 1 }}</span>
          </div>
          <div class="question-text">{{ currentQuestion.question }}</div>

          <!-- 单选题选项 -->
          <div v-if="currentQuestion.type === 'single'" class="options-list">
            <el-radio-group v-model="userAnswers[currentQuestion.id]" @change="handleAnswerChange">
              <el-radio
                v-for="(option, idx) in currentQuestion.options"
                :key="idx"
                :label="String.fromCharCode(65 + idx)"
                class="option-item"
              >
                <span class="option-label">{{ String.fromCharCode(65 + idx) }}.</span>
                {{ option }}
              </el-radio>
            </el-radio-group>
          </div>

          <!-- 多选题选项 -->
          <div v-else-if="currentQuestion.type === 'multiple'" class="options-list">
            <el-checkbox-group v-model="userAnswers[currentQuestion.id]" @change="handleAnswerChange">
              <el-checkbox
                v-for="(option, idx) in currentQuestion.options"
                :key="idx"
                :label="String.fromCharCode(65 + idx)"
                class="option-item"
              >
                <span class="option-label">{{ String.fromCharCode(65 + idx) }}.</span>
                {{ option }}
              </el-checkbox>
            </el-checkbox-group>
          </div>

          <!-- 判断题选项 -->
          <div v-else-if="currentQuestion.type === 'judge'" class="options-list">
            <el-radio-group v-model="userAnswers[currentQuestion.id]" @change="handleAnswerChange">
              <el-radio label="A" class="option-item">正确</el-radio>
              <el-radio label="B" class="option-item">错误</el-radio>
            </el-radio-group>
          </div>
        </div>

        <!-- 导航按钮 -->
        <div class="nav-buttons">
          <el-button
            type="primary"
            :disabled="currentIndex === 0"
            @click="goToPrev"
            class="nav-btn"
          >
            <el-icon><ArrowLeft /></el-icon> 上一题
          </el-button>
          <el-button
            type="primary"
            :disabled="currentIndex === examQuestions.length - 1"
            @click="goToNext"
            class="nav-btn"
          >
            下一题 <el-icon><ArrowRight /></el-icon>
          </el-button>
          <el-button type="danger" @click="submitExam" class="nav-btn submit-btn">
            <el-icon><CircleCheck /></el-icon> 交卷
          </el-button>
        </div>
      </main>

      <!-- 右侧：答题卡 -->
      <aside class="answer-sheet">
        <div class="answer-sheet-title">
          <el-icon><Grid /></el-icon>
          <span>答题卡</span>
        </div>
        <div class="answer-sheet-legend">
          <div class="legend-item">
            <span class="legend-dot answered"></span>
            <span>已答</span>
          </div>
          <div class="legend-item">
            <span class="legend-dot current"></span>
            <span>当前</span>
          </div>
          <div class="legend-item">
            <span class="legend-dot unanswered"></span>
            <span>未答</span>
          </div>
        </div>
        <div class="answer-sheet-grid">
          <div
            v-for="(q, index) in examQuestions"
            :key="q.id"
            class="answer-sheet-item"
            :class="{
              answered: isAnswered(q.id),
              current: currentIndex === index
            }"
            @click="goToQuestion(index)"
          >
            {{ index + 1 }}
          </div>
        </div>
      </aside>
    </div>

    <!-- 结果面板（交卷后显示） -->
    <div v-if="showResult" class="result-overlay">
      <div class="result-panel">
        <h2 class="result-title">
          <el-icon :size="32" :color="score >= 60 ? '#67C23A' : '#F56C6C'"><Trophy /></el-icon>
          考试成绩
        </h2>

        <!-- 成绩概览 -->
        <div class="score-overview">
          <div class="score-ring" :class="{ pass: score >= 60 }">
            <span class="score-number">{{ score }}</span>
            <span class="score-label">分</span>
          </div>
          <div class="score-stats">
            <div class="stat-item">
              <span class="stat-label">总题数</span>
              <span class="stat-value">{{ examQuestions.length }}</span>
            </div>
            <div class="stat-item">
              <span class="stat-label">答对</span>
              <span class="stat-value correct">{{ correctCount }}</span>
            </div>
            <div class="stat-item">
              <span class="stat-label">答错</span>
              <span class="stat-value wrong">{{ wrongCount }}</span>
            </div>
            <div class="stat-item">
              <span class="stat-label">正确率</span>
              <span class="stat-value">{{ accuracy }}%</span>
            </div>
          </div>
        </div>

        <!-- 错题本 -->
        <div v-if="wrongQuestions.length > 0" class="wrong-questions">
          <h3 class="wrong-title">
            <el-icon><Warning /></el-icon>
            错题本
          </h3>
          <div class="wrong-list">
            <div
              v-for="(item, index) in wrongQuestions"
              :key="item.question.id"
              class="wrong-item"
            >
              <div class="wrong-question-header">
                <el-tag :type="getQuestionTypeTag(item.question.type)" size="small">
                  {{ getQuestionTypeLabel(item.question.type) }}
                </el-tag>
                <span class="wrong-number">第 {{ index + 1 }} 题</span>
              </div>
              <div class="wrong-question-text">{{ item.question.question }}</div>
              <div class="wrong-answers">
                <div class="wrong-answer wrong">
                  <span class="answer-label">你的答案：</span>
                  <span class="answer-value">{{ formatAnswer(item.userAnswer) }}</span>
                </div>
                <div class="wrong-answer correct">
                  <span class="answer-label">正确答案：</span>
                  <span class="answer-value">{{ formatAnswer(item.question.correctAnswer) }}</span>
                </div>
              </div>
              <div class="wrong-analysis">
                <el-icon><InfoFilled /></el-icon>
                <span>解析：{{ item.question.analysis || '暂无解析' }}</span>
              </div>
            </div>
          </div>
        </div>

        <!-- 全对提示 -->
        <div v-else-if="allAnswered" class="all-correct">
          <el-icon :size="48" color="#67C23A"><CircleCheck /></el-icon>
          <p>太棒了！全部答对！</p>
        </div>

        <!-- 未全部作答提示 -->
        <div v-else class="all-correct">
          <el-icon :size="48" color="#E6A23C"><Warning /></el-icon>
          <p>还有题目未作答哦！</p>
        </div>

        <!-- 操作按钮 -->
        <div class="result-actions">
          <el-button type="primary" size="large" @click="restartExam">
            <el-icon><RefreshRight /></el-icon> 重新考试
          </el-button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
/**
 * ============================================
 * 在线考试系统 - Vue 3 Composition API
 * ============================================
 * 功能：
 * 1. 本地生成 1000 道模拟题库（单选/多选/判断）
 * 2. 随机抽取 20 道题目进行考试
 * 3. 60 分钟倒计时，自动交卷
 * 4. 答题卡导航、上一题/下一题切换
 * 5. 交卷后显示成绩和错题本
 * ============================================
 */

import { ref, reactive, computed, onMounted, onUnmounted } from 'vue'
import { ElMessageBox, ElMessage } from 'element-plus'
import {
  Monitor,
  Clock,
  ArrowLeft,
  ArrowRight,
  CircleCheck,
  Grid,
  Trophy,
  Warning,
  InfoFilled,
  RefreshRight
} from '@element-plus/icons-vue'
import { generateQuestionBank, drawQuestions, type Question } from '@/data/questions'

// ============================================
// 1. 常量与配置
// ============================================

/** 考试总题数 */
const TOTAL_QUESTIONS = 20
/** 考试总时长（分钟） */
const EXAM_DURATION_MINUTES = 60

// ============================================
// 2. 响应式状态定义
// ============================================

const questionBank = ref<Question[]>([])
const examQuestions = ref<Question[]>([])
const userAnswers = reactive<Record<string, string | string[]>>({})
const currentIndex = ref(0)
const showResult = ref(false)
const remainingSeconds = ref(EXAM_DURATION_MINUTES * 60)
let timerInterval: ReturnType<typeof setInterval> | undefined = undefined

// ============================================
// 3. 计算属性
// ============================================

const currentQuestion = computed(() => examQuestions.value[currentIndex.value] || null)

const formattedTime = computed(() => {
  const minutes = Math.floor(remainingSeconds.value / 60)
  const seconds = remainingSeconds.value % 60
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`
})

const timerType = computed(() => {
  if (remainingSeconds.value <= 300) return 'danger'
  if (remainingSeconds.value <= 600) return 'warning'
  return 'primary'
})

const score = computed(() => {
  let total = 0
  examQuestions.value.forEach((q) => {
    if (isAnswerCorrect(q)) total += 5
  })
  return total
})

const correctCount = computed(() => {
  return examQuestions.value.filter((q) => isAnswerCorrect(q)).length
})

const wrongCount = computed(() => {
  return examQuestions.value.filter((q) => !isAnswerCorrect(q) && isAnswered(q.id)).length
})

const accuracy = computed(() => {
  if (examQuestions.value.length === 0) return 0
  return Math.round((correctCount.value / examQuestions.value.length) * 100)
})

const wrongQuestions = computed(() => {
  return examQuestions.value
    .filter((q) => !isAnswerCorrect(q) && isAnswered(q.id))
    .map((q) => ({
      question: q,
      userAnswer: userAnswers[q.id]
    }))
})

/** 是否全部作答 */
const allAnswered = computed(() => {
  return examQuestions.value.every((q) => isAnswered(q.id))
})

// ============================================
// 4. 辅助函数
// ============================================

function isAnswered(questionId: string): boolean {
  const answer = userAnswers[questionId]
  if (Array.isArray(answer)) return answer.length > 0
  return answer !== undefined && answer !== ''
}

function isAnswerCorrect(question: Question): boolean {
  if (!question) return false
  const userAnswer = userAnswers[question.id]
  // 未作答 - 检查 undefined、空字符串、空数组
  if (userAnswer === undefined || userAnswer === '' || (Array.isArray(userAnswer) && userAnswer.length === 0)) {
    return false
  }

  const correctAnswer = question.correctAnswer

  if (Array.isArray(correctAnswer)) {
    if (!Array.isArray(userAnswer)) return false
    const sortedUser = [...userAnswer].sort()
    const sortedCorrect = [...correctAnswer].sort()
    return JSON.stringify(sortedUser) === JSON.stringify(sortedCorrect)
  }
  return userAnswer === correctAnswer
}

function getQuestionTypeLabel(type: string): string {
  const labels: Record<string, string> = { single: '单选题', multiple: '多选题', judge: '判断题' }
  return labels[type] || type
}

function getQuestionTypeTag(type: string): string {
  const tags: Record<string, string> = { single: '', multiple: 'success', judge: 'warning' }
  return tags[type] || ''
}

function formatAnswer(answer: string | string[] | undefined): string {
  if (Array.isArray(answer)) return answer.sort().join('、') || '未作答'
  if (answer === undefined || answer === '') return '未作答'
  if (answer === 'A') return '正确'
  if (answer === 'B') return '错误'
  return answer
}

// ============================================
// 5. 导航与交互
// ============================================

function goToPrev() {
  if (currentIndex.value > 0) currentIndex.value--
}

function goToNext() {
  if (currentIndex.value < examQuestions.value.length - 1) currentIndex.value++
}

function goToQuestion(index: number) {
  if (index >= 0 && index < examQuestions.value.length) {
    currentIndex.value = index
  }
}

function handleAnswerChange() {}

// ============================================
// 6. 倒计时逻辑
// ============================================

function startTimer() {
  if (timerInterval) clearInterval(timerInterval)
  timerInterval = setInterval(() => {
    if (remainingSeconds.value > 0) {
      remainingSeconds.value--
    } else {
      clearInterval(timerInterval)
      timerInterval = undefined
      ElMessage.warning('考试时间到，系统将自动交卷')
      autoSubmit()
    }
  }, 1000)
}

function stopTimer() {
  if (timerInterval) {
    clearInterval(timerInterval)
    timerInterval = undefined
  }
}

// ============================================
// 7. 交卷逻辑
// ============================================

function submitExam() {
  const unanswered = examQuestions.value.filter((q: any) => !isAnswered(q.id)).length
  let confirmMessage = '确定要交卷吗？'
  if (unanswered > 0) {
    confirmMessage = `您还有 ${unanswered} 道题未作答，确定要交卷吗？`
  }

  ElMessageBox.confirm(confirmMessage, '交卷确认', {
    confirmButtonText: '确认交卷',
    cancelButtonText: '继续答题',
    type: 'warning',
    center: true,
  })
    .then(() => {
      stopTimer()
      showResult.value = true
    })
    .catch(() => {})
}

function autoSubmit() {
  stopTimer()
  showResult.value = true
}

// ============================================
// 8. 重新开始考试
// ============================================

function restartExam() {
  showResult.value = false
  currentIndex.value = 0
  remainingSeconds.value = EXAM_DURATION_MINUTES * 60

  Object.keys(userAnswers).forEach(key => {
    delete userAnswers[key]
  })

  examQuestions.value = drawQuestions(questionBank.value, TOTAL_QUESTIONS)

  examQuestions.value.forEach((q) => {
    if (q.type === 'multiple') userAnswers[q.id] = []
  })

  startTimer()
  ElMessage.success('考试已开始，祝您答题顺利！')
}

// ============================================
// 9. 生命周期钩子
// ============================================

onMounted(async () => {
  questionBank.value = await generateQuestionBank()
  examQuestions.value = drawQuestions(questionBank.value, TOTAL_QUESTIONS)

  examQuestions.value.forEach((q) => {
    if (q.type === 'multiple') userAnswers[q.id] = []
  })

  startTimer()
  ElMessage.success('考试已开始，祝您答题顺利！')
})

onUnmounted(() => {
  stopTimer()
})
</script>

<style scoped>
.exam-wrapper {
  min-height: 100vh;
  background: linear-gradient(135deg, #f5f7fa 0%, #e4e8ec 100%);
  display: flex;
  flex-direction: column;
}

.exam-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 12px 24px;
  background: #fff;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.08);
  position: sticky;
  top: 0;
  z-index: 100;
}

.header-left {
  display: flex;
  align-items: center;
  gap: 8px;
}

.exam-title {
  font-size: 20px;
  font-weight: 600;
  color: #303133;
  margin: 0;
}

.header-center .progress-text {
  font-size: 15px;
  color: #606266;
  font-weight: 500;
}

.timer-tag {
  font-size: 16px;
  font-weight: 600;
  padding: 8px 16px;
  border-radius: 6px;
}

.timer-text {
  margin-left: 6px;
  font-family: 'Courier New', monospace;
}

.exam-body {
  display: flex;
  gap: 20px;
  padding: 24px;
  flex: 1;
  max-width: 1400px;
  margin: 0 auto;
  width: 100%;
}

.question-area {
  flex: 1;
  min-width: 0;
}

.question-card {
  background: #fff;
  border-radius: 12px;
  padding: 24px 32px;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.06);
  margin-bottom: 20px;
}

.question-header {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 16px;
}

.question-number {
  font-size: 14px;
  color: #909399;
  font-weight: 500;
}

.question-text {
  font-size: 17px;
  font-weight: 500;
  color: #303133;
  line-height: 1.8;
  margin-bottom: 24px;
}

.options-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.option-item {
  padding: 12px 16px;
  border-radius: 8px;
  transition: background-color 0.2s;
  width: 100%;
}

.option-item:hover {
  background-color: #f5f7fa;
}

.option-label {
  font-weight: 600;
  color: #409EFF;
  margin-right: 4px;
}

.nav-buttons {
  display: flex;
  justify-content: center;
  gap: 16px;
  padding: 16px 0;
}

.nav-btn {
  min-width: 120px;
  padding: 12px 24px;
  font-size: 15px;
}

.submit-btn {
  background: linear-gradient(135deg, #f56c6c 0%, #e64c4c 100%);
  border: none;
}

.submit-btn:hover {
  background: linear-gradient(135deg, #e64c4c 0%, #d43c3c 100%);
}

.answer-sheet {
  width: 280px;
  flex-shrink: 0;
  background: #fff;
  border-radius: 12px;
  padding: 20px;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.06);
  height: fit-content;
  position: sticky;
  top: 80px;
}

.answer-sheet-title {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 16px;
  font-weight: 600;
  color: #303133;
  margin-bottom: 16px;
  padding-bottom: 12px;
  border-bottom: 1px solid #ebeef5;
}

.answer-sheet-legend {
  display: flex;
  gap: 16px;
  margin-bottom: 16px;
  padding-bottom: 12px;
  border-bottom: 1px solid #ebeef5;
}

.legend-item {
  display: flex;
  align-items: center;
  gap: 4px;
  font-size: 12px;
  color: #606266;
}

.legend-dot {
  width: 12px;
  height: 12px;
  border-radius: 50%;
  display: inline-block;
}

.legend-dot.answered {
  background-color: #67c23a;
}

.legend-dot.current {
  background-color: #409eff;
}

.legend-dot.unanswered {
  background-color: #dcdfe6;
}

.answer-sheet-grid {
  display: grid;
  grid-template-columns: repeat(5, 1fr);
  gap: 8px;
}

.answer-sheet-item {
  width: 40px;
  height: 40px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 8px;
  font-size: 14px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.2s;
  background: #f5f7fa;
  color: #606266;
  border: 2px solid transparent;
}

.answer-sheet-item:hover {
  transform: scale(1.1);
}

.answer-sheet-item.answered {
  background: #f0f9eb;
  color: #67c23a;
  border-color: #67c23a;
  font-weight: 600;
}

.answer-sheet-item.current {
  background: #ecf5ff;
  color: #409eff;
  border-color: #409eff;
  font-weight: 600;
  animation: pulse 1.5s infinite;
}

@keyframes pulse {
  0%, 100% { box-shadow: 0 0 0 0 rgba(64, 158, 255, 0.4); }
  50% { box-shadow: 0 0 0 6px rgba(64, 158, 255, 0); }
}

.result-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.5);
  display: flex;
  align-items: flex-start;
  justify-content: center;
  z-index: 2000;
  overflow-y: auto;
  padding: 40px 20px;
}

.result-panel {
  background: #fff;
  border-radius: 16px;
  padding: 32px;
  width: 100%;
  max-width: 800px;
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.15);
}

.result-title {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  font-size: 24px;
  font-weight: 600;
  color: #303133;
  margin-bottom: 24px;
}

.score-overview {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 40px;
  padding: 24px;
  background: linear-gradient(135deg, #f5f7fa 0%, #eef1f6 100%);
  border-radius: 12px;
  margin-bottom: 24px;
}

.score-ring {
  width: 120px;
  height: 120px;
  border-radius: 50%;
  background: linear-gradient(135deg, #f56c6c 0%, #e64c4c 100%);
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  box-shadow: 0 4px 12px rgba(245, 108, 108, 0.3);
}

.score-ring.pass {
  background: linear-gradient(135deg, #67c23a 0%, #4cb824 100%);
  box-shadow: 0 4px 12px rgba(103, 194, 58, 0.3);
}

.score-number {
  font-size: 36px;
  font-weight: 700;
  color: #fff;
}

.score-label {
  font-size: 14px;
  color: rgba(255, 255, 255, 0.9);
}

.score-stats {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.stat-item {
  display: flex;
  justify-content: space-between;
  gap: 24px;
  font-size: 15px;
}

.stat-label {
  color: #606266;
}

.stat-value {
  font-weight: 600;
  color: #303133;
  min-width: 40px;
  text-align: right;
}

.stat-value.correct {
  color: #67c23a;
}

.stat-value.wrong {
  color: #f56c6c;
}

.wrong-questions {
  margin-bottom: 24px;
}

.wrong-title {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 18px;
  font-weight: 600;
  color: #f56c6c;
  margin-bottom: 16px;
}

.wrong-list {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.wrong-item {
  background: #fdf6f6;
  border: 1px solid #fde2e2;
  border-radius: 10px;
  padding: 16px 20px;
}

.wrong-question-header {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 8px;
}

.wrong-number {
  font-size: 13px;
  color: #909399;
}

.wrong-question-text {
  font-size: 15px;
  font-weight: 500;
  color: #303133;
  margin-bottom: 12px;
  line-height: 1.6;
}

.wrong-answers {
  display: flex;
  flex-direction: column;
  gap: 6px;
  margin-bottom: 10px;
}

.wrong-answer {
  font-size: 14px;
}

.wrong-answer.wrong .answer-value {
  color: #f56c6c;
  font-weight: 600;
}

.wrong-answer.correct .answer-value {
  color: #67c23a;
  font-weight: 600;
}

.answer-label {
  color: #606266;
}

.wrong-analysis {
  display: flex;
  align-items: flex-start;
  gap: 6px;
  font-size: 13px;
  color: #409eff;
  background: #ecf5ff;
  padding: 10px 12px;
  border-radius: 6px;
  line-height: 1.5;
}

.all-correct {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;
  padding: 40px;
  color: #67c23a;
  font-size: 18px;
  font-weight: 500;
}

.result-actions {
  display: flex;
  justify-content: center;
  padding-top: 16px;
  border-top: 1px solid #ebeef5;
}

@media (max-width: 900px) {
  .exam-body {
    flex-direction: column;
  }

  .answer-sheet {
    width: 100%;
    position: static;
  }

  .score-overview {
    flex-direction: column;
    gap: 20px;
  }

  .nav-buttons {
    flex-wrap: wrap;
  }
}
</style>
