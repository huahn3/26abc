import type { MathQuestion } from '../data/math';

const AI_ENDPOINT = 'https://apihub.agnes-ai.com/v1/chat/completions';
const AI_MODEL = 'agnes-2.0-flash';

let apiKey = '';

export function setAIKey(key: string) {
  apiKey = key;
}

function buildQuestionDesc(q: MathQuestion): string {
  switch (q.type) {
    case 'count':
      return `图上有${q.countA}个${q.emoji}`;
    case 'compare':
      return `左边有${q.countA}个${q.emoji}，右边有${q.countB}个${q.emoji}`;
    case 'decompose':
      return `总数${q.targetNumber}，已经有${q.countA}个${q.emoji}，还需要几个？`;
  }
}

export async function getAIHint(
  questionType: string,
  question: MathQuestion,
  wrongAnswer?: number | string,
): Promise<string | null> {
  if (!apiKey) {
    try {
      apiKey = import.meta.env.VITE_AGNES_API_KEY || '';
    } catch {}
  }
  if (!apiKey) return null;

  const desc = buildQuestionDesc(question);
  const correct = question.correctAnswer;

  const systemPrompt =
    '你是幼儿数学启蒙老师，针对6岁孩子。根据题目和孩子的错误答案，给出简短有趣的提示（不超过30字）。用中文，语气可爱鼓励。不可以直接说出答案。';

  let userPrompt = `题目类型：${questionType}\n题目描述：${desc}\n正确答案：${correct}`;
  if (wrongAnswer != null) {
    userPrompt += `\n孩子选了：${wrongAnswer}（错误）`;
  }

  try {
    const res = await fetch(AI_ENDPOINT, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: AI_MODEL,
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt },
        ],
      }),
      signal: AbortSignal.timeout(10000),
    });

    if (!res.ok) return null;

    const data = await res.json();
    return data.choices?.[0]?.message?.content || null;
  } catch {
    return null;
  }
}
