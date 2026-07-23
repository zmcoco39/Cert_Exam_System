/**
 * 题目类型定义
 */
export interface Question {
  id: string
  type: 'single' | 'multiple' | 'judge'
  question: string
  options: string[]
  correctAnswer: string | string[]
  analysis: string
}

// JSON 数据接口
interface SingleChoiceSubject {
  subject: string
  items: {
    q: string
    options: string[]
    answer: string
  }[]
}

interface MultipleChoiceItem {
  q: string
  options: string[]
  answer: string[]
}

interface JudgeItem {
  q: string
  answer: string
}

// 动态导入 JSON 文件
const singleData = () => import('./questions/single.json')
const multipleData = () => import('./questions/multiple.json')
const judgeData = () => import('./questions/judge.json')

/**
 * 生成单选题题库
 */
export async function generateSingleChoiceQuestions(): Promise<Question[]> {
  const data = await singleData()
  const subjects = data.default as SingleChoiceSubject[]
  const questions: Question[] = []

  let id = 1
  subjects.forEach(subject => {
    subject.items.forEach(item => {
      questions.push({
        id: `single_${id++}`,
        type: 'single',
        question: item.q,
        options: item.options,
        correctAnswer: item.answer,
        analysis: `本题考查${subject.subject}相关知识，正确答案是 ${item.answer}。`
      })
    })
  })

  return questions
}

/**
 * 生成多选题题库
 */
export async function generateMultipleChoiceQuestions(): Promise<Question[]> {
  const data = await multipleData()
  const items = data.default as MultipleChoiceItem[]
  const questions: Question[] = []

  items.forEach((item, index) => {
    questions.push({
      id: `multiple_${index + 1}`,
      type: 'multiple',
      question: item.q,
      options: item.options,
      correctAnswer: item.answer,
      analysis: `本题考查多选知识，正确答案是 ${item.answer.join('、')}。`
    })
  })

  return questions
}

/**
 * 生成判断题题库
 */
export async function generateJudgeQuestions(): Promise<Question[]> {
  const data = await judgeData()
  const items = data.default as JudgeItem[]
  const questions: Question[] = []

  items.forEach((item, index) => {
    questions.push({
      id: `judge_${index + 1}`,
      type: 'judge',
      question: item.q,
      options: ['正确', '错误'],
      correctAnswer: item.answer,
      analysis: `本题判断正误，正确答案是 ${item.answer === 'A' ? '正确' : '错误'}。`
    })
  })

  return questions
}

/**
 * 生成完整的本地题库
 */
export async function generateQuestionBank(): Promise<Question[]> {
  const [singleChoice, multipleChoice, judge] = await Promise.all([
    generateSingleChoiceQuestions(),
    generateMultipleChoiceQuestions(),
    generateJudgeQuestions()
  ])

  const allQuestions = [...singleChoice, ...multipleChoice, ...judge]
  return shuffleArray(allQuestions)
}

/**
 * Fisher-Yates 洗牌算法
 */
export function shuffleArray<T>(array: T[]): T[] {
  const shuffled = [...array]
  const len = shuffled.length
  for (let i = len - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]]
  }
  return shuffled
}

/**
 * 从题库中随机抽取指定数量的题目
 */
export function drawQuestions(bank: Question[], count: number): Question[] {
  const shuffled = shuffleArray(bank)
  return shuffled.slice(0, count)
}
