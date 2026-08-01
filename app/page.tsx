"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";

const chapters = [
  ["intuition", "01 · 直觉"],
  ["tokens", "02 · 词元"],
  ["vectors", "03 · 向量"],
  ["attention", "04 · 注意力"],
  ["block", "05 · Transformer"],
  ["training", "06 · 训练与生成"],
  ["posttraining", "07 · 后训练"],
  ["scale", "08 · 规模"],
];

const tokenColors = ["coral", "gold", "mint", "blue", "violet", "pink"];

const knownWords = [
  "Transformer",
  "OpenAI",
  "人工智能",
  "大模型",
  "雨天",
  "城市",
  "安静",
  "今天",
  "学习",
  "模型",
  "理解",
  "语言",
];

function demoTokenize(text: string) {
  const result: string[] = [];
  let rest = text.trim();
  while (rest.length) {
    if (/^\s/.test(rest)) {
      rest = rest.slice(1);
      continue;
    }
    const known = knownWords.find((word) => rest.startsWith(word));
    if (known) {
      result.push(known);
      rest = rest.slice(known.length);
      continue;
    }
    const latin = rest.match(/^[A-Za-z0-9]+/);
    if (latin) {
      const word = latin[0];
      if (word.length > 7) {
        result.push(word.slice(0, 4), `##${word.slice(4)}`);
      } else {
        result.push(word);
      }
      rest = rest.slice(word.length);
      continue;
    }
    result.push(rest[0]);
    rest = rest.slice(1);
  }
  return result.slice(0, 16);
}

const embeddingWords = [
  { word: "国王", bars: [88, 20, 82, 64, 44], note: "人类 + 男性 + 王室" },
  { word: "王后", bars: [86, 84, 20, 63, 45], note: "人类 + 女性 + 王室" },
  { word: "男人", bars: [79, 18, 84, 18, 42], note: "人类 + 男性" },
  { word: "女人", bars: [81, 86, 18, 19, 43], note: "人类 + 女性" },
];

const attentionTokens = ["小猫", "坐在", "垫子上", "因为", "它", "困了"];
const attentionMatrix = [
  [0.51, 0.12, 0.11, 0.07, 0.13, 0.06],
  [0.31, 0.23, 0.22, 0.06, 0.1, 0.08],
  [0.22, 0.25, 0.34, 0.05, 0.08, 0.06],
  [0.13, 0.08, 0.07, 0.28, 0.18, 0.26],
  [0.62, 0.06, 0.08, 0.05, 0.12, 0.07],
  [0.29, 0.06, 0.08, 0.13, 0.31, 0.13],
];

const stages = [
  { short: "词元", title: "切成模型认识的小块", output: "[雨天] [的] [城市] [很] [安静]", tone: "coral" },
  { short: "向量", title: "把每个词元变成一串数字", output: "[0.21, −0.73, 0.08, …] + 位置", tone: "gold" },
  { short: "注意力", title: "让每个词元查看相关上下文", output: "“它” 重点连接 “小猫”", tone: "mint" },
  { short: "思考", title: "逐位置加工信息", output: "前馈网络：特征变换与记忆", tone: "blue" },
  { short: "概率", title: "为下一个词元打分", output: "。 48%　但 19%　而 11%", tone: "violet" },
];

const quizItems = [
  { prompt: "天空乌云密布，马上要___。", answer: "下雨", options: ["下雨", "唱歌", "变甜"] },
  { prompt: "巴黎是法国的___。", answer: "首都", options: ["海洋", "首都", "水果"] },
  { prompt: "1、1、2、3、5、___。", answer: "8", options: ["6", "7", "8"] },
];

const baseCandidates = [
  { token: "安静", logit: 3.2, color: "var(--coral)" },
  { token: "美丽", logit: 2.5, color: "var(--gold)" },
  { token: "潮湿", logit: 1.9, color: "var(--mint)" },
  { token: "遥远", logit: 0.9, color: "var(--blue)" },
  { token: "发光", logit: 0.5, color: "var(--violet)" },
];

const postTrainingStages = [
  {
    label: "基础模型",
    tag: "Pre-training",
    goal: "学会语言与世界模式",
    answer: "会议纪要是一种记录会议过程和内容的文档。会议通常由主持人……",
    note: "它擅长“接着写”，但未必理解你希望它执行指令。",
    tone: "coral",
  },
  {
    label: "指令微调",
    tag: "SFT",
    goal: "学会按示范回答",
    answer: "1. 周五前完成首页原型\n2. 林晓负责用户测试\n3. 下周一复盘数据",
    note: "用“指令 → 理想回答”样本继续做下一个词预测。",
    tone: "gold",
  },
  {
    label: "偏好训练",
    tag: "RLHF / DPO",
    goal: "在多个可行回答中选更好的",
    answer: "本周决定：① 周五交付首页原型；② 林晓负责 5 位用户测试；③ 下周一按转化率复盘。",
    note: "让清晰、相关、有帮助的回答获得更高概率。",
    tone: "mint",
  },
  {
    label: "对齐后的助手",
    tag: "Aligned model",
    goal: "兼顾有用、诚实、安全与可控",
    answer: "本周决定：① 周五交付首页原型；② 林晓负责 5 位用户测试；③ 下周一复盘。待确认：原始纪要未给出测试名单与转化率口径。",
    note: "会完成任务，也会标出不确定性与必要边界。",
    tone: "violet",
  },
];

const tuningModes = {
  full: { label: "全量微调", ratio: "接近 100%", cells: 96, target: "更新原模型的大量权重", detail: "能力强、成本高，也更容易覆盖原有能力。" },
  lora: { label: "LoRA", ratio: "常低于 2%", cells: 12, target: "冻结基座，训练新增的小矩阵", detail: "用很少的可训练参数改变行为，是常见的高效微调方式。" },
  prompt: { label: "软提示微调", ratio: "远低于 1%", cells: 4, target: "冻结基座，只训练输入侧的虚拟向量", detail: "像给模型学一段不可见的提示，不改主体网络。" },
};

function softmax(temperature: number) {
  const values = baseCandidates.map((item) => Math.exp(item.logit / temperature));
  const total = values.reduce((sum, value) => sum + value, 0);
  return values.map((value) => value / total);
}

export default function Home() {
  const [sentence, setSentence] = useState("雨天的城市很安静。 ");
  const [vectorIndex, setVectorIndex] = useState(0);
  const [attentionIndex, setAttentionIndex] = useState(4);
  const [stage, setStage] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [mode, setMode] = useState<"train" | "generate">("generate");
  const [temperature, setTemperature] = useState(0.8);
  const [picked, setPicked] = useState("安静");
  const [trail, setTrail] = useState<string[]>([]);
  const [quizIndex, setQuizIndex] = useState(0);
  const [quizChoice, setQuizChoice] = useState<string | null>(null);
  const [params, setParams] = useState(56);
  const [data, setData] = useState(72);
  const [compute, setCompute] = useState(64);
  const [postStage, setPostStage] = useState(0);
  const [tuneMode, setTuneMode] = useState<keyof typeof tuningModes>("lora");
  const [preferenceChoice, setPreferenceChoice] = useState<"a" | "b" | null>(null);
  const [activeSection, setActiveSection] = useState("intuition");
  const heroRef = useRef<HTMLDivElement>(null);

  const tokens = useMemo(() => demoTokenize(sentence), [sentence]);
  const probabilities = useMemo(() => softmax(temperature), [temperature]);
  const strength = Math.round(Math.pow((params * data * compute) / 1000000, 1 / 3));

  useEffect(() => {
    if (!playing) return;
    const timer = window.setInterval(() => {
      setStage((current) => {
        if (current === stages.length - 1) {
          setPlaying(false);
          return current;
        }
        return current + 1;
      });
    }, 1450);
    return () => window.clearInterval(timer);
  }, [playing]);

  useEffect(() => {
    const sections = document.querySelectorAll<HTMLElement>("[data-chapter]");
    const revealObserver = new IntersectionObserver(
      (entries) => entries.forEach((entry) => entry.isIntersecting && entry.target.classList.add("is-visible")),
      { threshold: 0.14 },
    );
    const navObserver = new IntersectionObserver(
      (entries) => entries.forEach((entry) => entry.isIntersecting && setActiveSection(entry.target.id)),
      { rootMargin: "-35% 0px -55%", threshold: 0 },
    );
    sections.forEach((section) => {
      revealObserver.observe(section);
      navObserver.observe(section);
    });
    return () => {
      revealObserver.disconnect();
      navObserver.disconnect();
    };
  }, []);

  function sampleToken() {
    let pointer = Math.random();
    let next = baseCandidates[0].token;
    for (let index = 0; index < probabilities.length; index += 1) {
      pointer -= probabilities[index];
      if (pointer <= 0) {
        next = baseCandidates[index].token;
        break;
      }
    }
    setPicked(next);
    setTrail((current) => [...current.slice(-5), next]);
  }

  function startJourney() {
    setStage(0);
    setPlaying(true);
    document.querySelector("#tokens")?.scrollIntoView({ behavior: "smooth" });
  }

  return (
    <main>
      <header className="topbar">
        <a className="brand" href="#top" aria-label="返回顶部">
          <span className="brand-mark" aria-hidden="true"><i /><i /><i /></span>
          <span>Transformer Lab</span>
        </a>
        <nav aria-label="章节导航">
          {chapters.map(([id, label]) => (
            <a key={id} href={`#${id}`} className={activeSection === id ? "active" : ""}>{label}</a>
          ))}
        </nav>
        <a className="top-cta" href="#training">亲手试试 <span>↘</span></a>
      </header>

      <section className="hero" id="top" ref={heroRef}>
        <div className="hero-grid" aria-hidden="true" />
        <div className="hero-copy">
          <p className="eyebrow"><span /> 一次从直觉到实现的可视化旅程</p>
          <h1>拆开一台<br /><em>语言预测机</em></h1>
          <p className="hero-lede">
            大模型看起来会思考、写作、编程。它的核心动作却非常朴素：
            <strong>读入一串词，预测下一个词。</strong>
          </p>
          <div className="hero-actions">
            <button className="primary-button" onClick={startJourney}>开始拆解 <span>→</span></button>
            <span className="time-note"><b>≈ 16 分钟</b> · 无需数学基础</span>
          </div>
        </div>

        <div className="prediction-machine" aria-label="下一个词预测动画">
          <div className="machine-label"><span>LIVE</span> 模型正在预测</div>
          <div className="prompt-line">“雨天的城市很”</div>
          <div className="beam" />
          <div className="candidate candidate-a"><span>安静</span><b>48%</b></div>
          <div className="candidate candidate-b"><span>美丽</span><b>23%</b></div>
          <div className="candidate candidate-c"><span>潮湿</span><b>14%</b></div>
          <div className="machine-footer"><i /> 一次只生成一个词元，然后重复</div>
        </div>

        <div className="scroll-cue"><span>向下滚动</span><i /></div>
      </section>

      <section className="chapter intro-chapter reveal" id="intuition" data-chapter>
        <ChapterLabel number="01" label="先建立直觉" />
        <div className="split-heading">
          <h2>它不是在查答案，<br />而是在<em>续写世界。</em></h2>
          <p>想象一个读过海量文本的“超级自动补全”。每次看到前文，它都会计算：词表里的每一个词，谁最可能接在后面？</p>
        </div>
        <div className="intuition-strip">
          <div className="analogy">
            <span className="analogy-number">A</span>
            <p className="analogy-kicker">你已经会做这件事</p>
            <p className="analogy-sentence">“祝你生日＿＿”</p>
            <div className="analogy-answer">快乐 <b>≈ 99%</b></div>
          </div>
          <div className="equals" aria-hidden="true">≈</div>
          <div className="analogy dark">
            <span className="analogy-number">B</span>
            <p className="analogy-kicker">大模型也在做这件事</p>
            <p className="analogy-sentence">“量子纠缠是指两个粒子＿＿”</p>
            <div className="analogy-answer">之间 <b>18%</b></div>
          </div>
          <div className="repeat-note"><span>×</span><b>重复数十亿次</b><small>就涌现出翻译、推理、写代码…</small></div>
        </div>
        <Insight>模型没有保存一本可以翻页的百科全书。知识被“压缩”进了数十亿个参数之间的关系。</Insight>
      </section>

      <section className="chapter token-chapter reveal" id="tokens" data-chapter>
        <ChapterLabel number="02" label="语言如何进机器" />
        <div className="split-heading">
          <h2>第一步：<em>把句子切小。</em></h2>
          <p>计算机不直接认识文字。Tokenizer 会把文本切成“词元”（token），再把每个词元映射成一个整数编号。</p>
        </div>
        <div className="tokenizer-lab">
          <div className="lab-toolbar">
            <label htmlFor="token-input">输入一句话</label>
            <span>{tokens.length} 个词元 · 演示分词器</span>
          </div>
          <input
            id="token-input"
            value={sentence}
            maxLength={42}
            onChange={(event) => setSentence(event.target.value)}
            aria-label="输入一句话观察分词"
          />
          <div className="token-output" aria-live="polite">
            {tokens.length ? tokens.map((token, index) => (
              <div key={`${token}-${index}`} className={`token-piece ${tokenColors[index % tokenColors.length]}`} style={{ animationDelay: `${index * 70}ms` }}>
                <b>{token}</b><span>#{1042 + index * 791}</span>
              </div>
            )) : <p className="empty-state">在上方输入文字…</p>}
          </div>
          <div className="lab-footnote"><i>i</i> 真实分词器使用训练得到的子词词表；同一句话在不同模型中可能切得不同。这里用简化规则帮助理解。</div>
        </div>
        <div className="three-facts">
          <div><b>词元 ≠ 单词</b><p>它可以是一个字、半个英文单词、标点，甚至空格。</p></div>
          <div><b>词表 Vocabulary</b><p>模型通常从几万到几十万个词元中选择下一个。</p></div>
          <div><b>上下文窗口</b><p>一次能看到的词元数量有限，就像工作记忆的容量。</p></div>
        </div>
      </section>

      <section className="chapter vector-chapter reveal" id="vectors" data-chapter>
        <ChapterLabel number="03" label="文字如何变成意义" />
        <div className="split-heading light-heading">
          <h2>每个词，变成<br />意义空间里的<em>坐标。</em></h2>
          <p>Embedding 把词元编号查表变成向量。每一维不是人类手写的标签，而是在训练中自动形成的特征。</p>
        </div>
        <div className="vector-lab">
          <div className="word-selector" role="tablist" aria-label="选择一个词查看向量">
            {embeddingWords.map((item, index) => (
              <button key={item.word} role="tab" aria-selected={vectorIndex === index} onClick={() => setVectorIndex(index)}>{item.word}</button>
            ))}
          </div>
          <div className="vector-display">
            <div className="chosen-word">{embeddingWords[vectorIndex].word}<span>embedding</span></div>
            <div className="vector-bars">
              {embeddingWords[vectorIndex].bars.map((value, index) => (
                <div className="vector-row" key={index}>
                  <span>维度 {index + 1}</span>
                  <i><b style={{ width: `${value}%` }} /></i>
                  <code>{(value / 50 - 1).toFixed(2)}</code>
                </div>
              ))}
            </div>
            <p className="vector-note">概念示意：{embeddingWords[vectorIndex].note}</p>
          </div>
          <div className="analogy-equation" aria-label="词向量关系示意">
            <span>国王</span><i>−</i><span>男人</span><i>+</i><span>女人</span><i>=</i><strong>王后</strong>
          </div>
        </div>
        <Insight dark>位置编码会再告诉模型“谁先谁后”。否则“狗咬人”和“人咬狗”只是一袋相同的词。</Insight>
      </section>

      <section className="chapter attention-chapter reveal" id="attention" data-chapter>
        <ChapterLabel number="04" label="Transformer 的关键突破" />
        <div className="split-heading">
          <h2>注意力：<em>每个词</em><br />该看向谁？</h2>
          <p>Self-Attention 让句子中的每个词元，按相关程度“读取”其他词元的信息。不同语境，同一个词会得到不同的新表示。</p>
        </div>
        <div className="attention-lab">
          <div className="attention-topline">
            <span>点击一个词元，查看它的注意力分配</span>
            <small>颜色越深 = 关注越多</small>
          </div>
          <div className="attention-sentence">
            {attentionTokens.map((token, index) => (
              <button key={token} className={attentionIndex === index ? "selected" : ""} onClick={() => setAttentionIndex(index)}>
                <span>{token}</span><small>{index + 1}</small>
              </button>
            ))}
          </div>
          <div className="attention-bars">
            {attentionTokens.map((token, index) => {
              const weight = attentionMatrix[attentionIndex][index];
              return (
                <div className="attention-bar" key={token}>
                  <span>{token}</span>
                  <i><b style={{ width: `${weight * 100}%`, opacity: 0.28 + weight }} /></i>
                  <code>{Math.round(weight * 100)}%</code>
                </div>
              );
            })}
          </div>
          <div className="attention-explanation">
            <span className="focus-token">{attentionTokens[attentionIndex]}</span>
            <p>{attentionIndex === 4 ? "“它”最关注“小猫”，所以模型能把代词和它指向的对象联系起来。" : `“${attentionTokens[attentionIndex]}”正在汇总整句中与自己最相关的信息。`}</p>
          </div>
        </div>

        <div className="qkv-story">
          <div><b>Q</b><span>Query · 我在找什么？</span></div>
          <i>×</i>
          <div><b>K</b><span>Key · 我有什么标签？</span></div>
          <i>→</i>
          <div><b>分数</b><span>匹配程度</span></div>
          <i>×</i>
          <div><b>V</b><span>Value · 我携带的信息</span></div>
        </div>
        <p className="formula-caption">用 Q 和 K 的点积算相关性，经 softmax 变成总和为 1 的权重，再加权汇总 V。多头注意力 = 同时从多种角度找关系。</p>
      </section>

      <section className="chapter block-chapter reveal" id="block" data-chapter>
        <ChapterLabel number="05" label="组装 Transformer" />
        <div className="split-heading light-heading">
          <h2>把刚才的零件，<br /><em>层层堆叠。</em></h2>
          <p>一个 Transformer Block 主要由注意力和前馈网络组成，再用残差连接与归一化保持信息和训练稳定。</p>
        </div>
        <div className="pipeline-controls">
          <div className="mode-switch" aria-label="切换训练或生成模式">
            <button className={mode === "train" ? "active" : ""} onClick={() => setMode("train")}>训练时</button>
            <button className={mode === "generate" ? "active" : ""} onClick={() => setMode("generate")}>生成时</button>
          </div>
          <button className="play-button" onClick={() => { setStage(0); setPlaying(true); }}><span>{playing ? "●" : "▶"}</span> 播放一次数据流</button>
        </div>
        <div className="pipeline">
          {stages.map((item, index) => (
            <button
              key={item.short}
              className={`pipeline-stage ${item.tone} ${index === stage ? "current" : ""} ${index < stage ? "passed" : ""}`}
              onClick={() => { setStage(index); setPlaying(false); }}
            >
              <span className="stage-index">0{index + 1}</span>
              <b>{item.short}</b>
              <small>{item.title}</small>
              <code>{item.output}</code>
              {index < stages.length - 1 && <i className="stage-arrow">↓</i>}
            </button>
          ))}
          <div className="block-stack" aria-label="Transformer 层数示意">
            {[6, 5, 4, 3, 2, 1].map((number) => <i key={number} style={{ transform: `translate(${number * 3}px, ${number * -3}px)` }} />)}
            <span>× N 层</span>
          </div>
        </div>
        <div className="mode-explain">
          <b>{mode === "train" ? "训练：一次看很多正确答案" : "生成：只看左边，逐个往后写"}</b>
          <p>{mode === "train" ? "模型同时预测序列中每个位置的下一个词，比较预测和正确答案，用误差反向调整全部参数。" : "因果遮罩会挡住未来；模型选出一个新词元，把它接回输入，再重新跑一遍。"}</p>
        </div>
        <div className="implementation-map">
          <div className="implementation-head">
            <span>最小实现 · 伪代码</span>
            <small>生成式大模型通常使用 Decoder-only Transformer</small>
          </div>
          <div className="code-map">
            <code><i>01</i><span>x = 词元向量(ids) + 位置向量</span><b>准备输入</b></code>
            <code><i>02</i><span>重复 N 层:</span><b>堆深模型</b></code>
            <code className="indent"><i>03</i><span>x = <em>x +</em> Attention(Norm(x), 因果遮罩)</span><b>关联上下文</b></code>
            <code className="indent"><i>04</i><span>x = <em>x +</em> MLP(Norm(x))</span><b>加工特征</b></code>
            <code><i>05</i><span>logits = x × 词表矩阵</span><b>得到全词表分数</b></code>
            <code><i>06</i><span>loss.backward(); optimizer.step()</span><b>训练时更新参数</b></code>
          </div>
          <p>真正的工程实现主要是大规模矩阵乘法：GPU/TPU 并行计算，训练系统负责把数据与参数分散到许多芯片上。</p>
        </div>
      </section>

      <section className="chapter training-chapter reveal" id="training" data-chapter>
        <ChapterLabel number="06" label="模型如何学会" />
        <div className="split-heading">
          <h2>训练就是：<em>猜错、纠正，</em><br />再猜一次。</h2>
          <p>预训练从文本中自动制造海量练习题。模型预测下一个词，交叉熵损失衡量“错得多离谱”，梯度下降则不断调整参数。</p>
        </div>
        <div className="training-grid">
          <div className="quiz-card">
            <div className="card-kicker">训练小游戏 · 第 {quizIndex + 1}/3 题</div>
            <p>{quizItems[quizIndex].prompt}</p>
            <div className="quiz-options">
              {quizItems[quizIndex].options.map((option) => (
                <button
                  key={option}
                  className={quizChoice ? (option === quizItems[quizIndex].answer ? "correct" : option === quizChoice ? "wrong" : "") : ""}
                  onClick={() => setQuizChoice(option)}
                  disabled={quizChoice !== null}
                >{option}</button>
              ))}
            </div>
            <div className="quiz-feedback" aria-live="polite">
              {quizChoice ? (
                <><b>{quizChoice === quizItems[quizIndex].answer ? "预测正确，损失很小 ✓" : "预测偏了，产生较大损失"}</b><button onClick={() => { setQuizIndex((quizIndex + 1) % quizItems.length); setQuizChoice(null); }}>下一题 →</button></>
              ) : <span>选择模型最应该预测的词</span>}
            </div>
          </div>

          <div className="learning-loop">
            <div><span>1</span><b>前向传播</b><small>算出预测概率</small></div>
            <i>→</i>
            <div><span>2</span><b>计算损失</b><small>和正确答案比较</small></div>
            <i>→</i>
            <div><span>3</span><b>反向传播</b><small>找到参数该怎么改</small></div>
            <i className="loop-back">↩</i>
            <p>重复：大量文本 × 多轮训练</p>
          </div>
        </div>

        <div className="sampler-lab">
          <div className="sampler-copy">
            <p className="card-kicker">生成实验室</p>
            <h3>温度，控制模型有多“敢想”</h3>
            <p>低温会放大最高概率，输出稳定；高温会拉平概率，带来更多惊喜，也更容易跑偏。</p>
            <label htmlFor="temperature">Temperature <output>{temperature.toFixed(1)}</output></label>
            <input id="temperature" type="range" min="0.2" max="1.8" step="0.1" value={temperature} onChange={(event) => setTemperature(Number(event.target.value))} />
            <div className="temperature-labels"><span>更确定</span><span>更随机</span></div>
          </div>
          <div className="probability-panel">
            <p>“雨天的城市很 <strong>{picked}</strong>”</p>
            {baseCandidates.map((candidate, index) => (
              <div className="probability-row" key={candidate.token}>
                <span>{candidate.token}</span>
                <i><b style={{ width: `${probabilities[index] * 100}%`, background: candidate.color }} /></i>
                <code>{Math.round(probabilities[index] * 100)}%</code>
              </div>
            ))}
            <button className="sample-button" onClick={sampleToken}>按概率抽取一次 <span>↻</span></button>
            {trail.length > 0 && <div className="sample-history">刚才抽到：{trail.map((item, index) => <span key={`${item}-${index}`}>{item}</span>)}</div>}
          </div>
        </div>
      </section>

      <section className="chapter posttraining-chapter reveal" id="posttraining" data-chapter>
        <ChapterLabel number="07" label="从会续写到会合作" />
        <div className="split-heading light-heading">
          <h2>Post-training：<br />给能力装上<em>方向盘。</em></h2>
          <p>预训练解决“模型能做什么”，后训练更关心“它应该怎样回应”。底层仍是同一台下一个词预测机，但训练数据与目标函数变了，输出概率也随之改变。</p>
        </div>

        <div className="post-timeline" role="tablist" aria-label="查看后训练各阶段">
          {postTrainingStages.map((item, index) => (
            <button key={item.label} role="tab" aria-selected={postStage === index} onClick={() => setPostStage(index)}>
              <span>0{index + 1}</span><b>{item.label}</b><small>{item.tag}</small>
            </button>
          ))}
        </div>

        <div className={`behavior-console ${postTrainingStages[postStage].tone}`}>
          <div className="behavior-prompt">
            <span>同一个输入</span>
            <p>“请把这段会议纪要整理成三条行动项。”</p>
          </div>
          <div className="behavior-arrow"><i>→</i><small>概率分布改变</small></div>
          <div className="behavior-answer">
            <span>{postTrainingStages[postStage].label} · 输出</span>
            <p>{postTrainingStages[postStage].answer}</p>
            <small>{postTrainingStages[postStage].note}</small>
          </div>
          <div className="behavior-goal"><span>本阶段在优化</span><b>{postTrainingStages[postStage].goal}</b></div>
        </div>

        <div className="what-changes">
          <div className="tuning-copy">
            <p className="card-kicker">微调到底在调什么？</p>
            <h3>调的不是规则文本，<br />而是<em>参数。</em></h3>
            <p>训练会计算损失的梯度，再轻微移动神经网络中的数字权重。权重一变，同一个上下文经过注意力和 MLP 后得到的 logits 就会变，于是某些回答更可能出现。</p>
            <div className="tuning-tabs" role="tablist" aria-label="选择微调方式">
              {(Object.keys(tuningModes) as Array<keyof typeof tuningModes>).map((key) => (
                <button key={key} role="tab" aria-selected={tuneMode === key} onClick={() => setTuneMode(key)}>{tuningModes[key].label}</button>
              ))}
            </div>
          </div>
          <div className="parameter-console">
            <div className="parameter-head"><span>可训练参数示意</span><b>{tuningModes[tuneMode].ratio}</b></div>
            <div className={`parameter-grid ${tuneMode}`} aria-label={`${tuningModes[tuneMode].label}可训练参数比例示意`}>
              {Array.from({ length: 96 }, (_, index) => <i key={index} className={index < tuningModes[tuneMode].cells ? "trainable" : "frozen"} />)}
            </div>
            <div className="parameter-legend"><span><i className="trainable" />参与训练</span><span><i className="frozen" />保持冻结</span></div>
            <p><b>{tuningModes[tuneMode].target}</b>{tuningModes[tuneMode].detail}</p>
          </div>
        </div>

        <div className="preference-lab">
          <div className="preference-intro">
            <p className="card-kicker">偏好学习实验</p>
            <h3>“正确”之外，<br />什么叫“更好”？</h3>
            <p>对同一问题采样两个回答，让人或规则选择更好的一个。训练会提高 chosen 相对 rejected 的概率。</p>
            <code>&lt;prompt, chosen, rejected&gt;</code>
          </div>
          <div className="preference-duel">
            <p>问题：“我明天要面试，现在怎么准备？”</p>
            <button className={preferenceChoice === "a" ? "chosen" : preferenceChoice === "b" ? "rejected" : ""} onClick={() => setPreferenceChoice("a")}>
              <span>A</span><p>面试准备非常重要。你需要了解公司、复习知识、注意表达，并保持自信。祝你成功。</p><small>选择这个回答</small>
            </button>
            <button className={preferenceChoice === "b" ? "chosen" : preferenceChoice === "a" ? "rejected" : ""} onClick={() => setPreferenceChoice("b")}>
              <span>B</span><p>今晚用 45 分钟：15 分钟查公司，15 分钟写 3 个 STAR 案例，10 分钟录音模拟，5 分钟准备两个反问。</p><small>选择这个回答</small>
            </button>
            <div className="preference-result" aria-live="polite">
              {preferenceChoice ? <><b>你选择了回答 {preferenceChoice.toUpperCase()}</b><span>chosen 概率 ↑　rejected 概率 ↓</span></> : <span>选一个你认为更有帮助的回答</span>}
            </div>
            <div className="preference-methods">
              <p><b>RLHF</b><span>先用偏好训练奖励模型，再通过强化学习优化语言模型。</span></p>
              <p><b>DPO</b><span>跳过独立奖励模型，直接拉高 chosen 相对 rejected 的概率。</span></p>
            </div>
          </div>
        </div>

        <div className="alignment-map">
          <div className="alignment-title">
            <p className="card-kicker">那么，“对齐”到底是什么？</p>
            <h3>不是一个算法，<br />而是一整套目标与护栏。</h3>
          </div>
          <div className="alignment-layers">
            <div><span>会改权重</span><b>SFT</b><p>模仿高质量示范，学会指令格式、语气和任务习惯。</p></div>
            <div><span>会改权重</span><b>RLHF / DPO</b><p>用偏好信号塑造有用、诚实、安全等行为倾向。</p></div>
            <div><span>不改权重</span><b>系统提示与工具</b><p>运行时提供角色、规则、检索结果和外部行动能力。</p></div>
            <div><span>不改权重</span><b>评估与护栏</b><p>测试薄弱点，监测输入输出，并在产品层控制风险。</p></div>
          </div>
        </div>

        <Insight dark>后训练通常不是把新知识“塞进去”，而是在已有能力上重排回答的概率。对齐也不等于永远正确：它是在能力、帮助性、真实性与安全性之间持续做取舍。</Insight>
      </section>

      <section className="chapter scale-chapter reveal" id="scale" data-chapter>
        <ChapterLabel number="08" label="从模型到大模型" />
        <div className="split-heading">
          <h2>“大”不是魔法，<br />是三种规模的<em>协同。</em></h2>
          <p>Transformer 架构只是引擎。参数量、训练数据和计算资源一起扩大，能力才会提升；其中任何一项成为短板，另外两项都会浪费。</p>
        </div>
        <div className="scale-console">
          <div className="scale-sliders">
            <ScaleSlider label="参数" detail="模型容量" value={params} onChange={setParams} color="coral" />
            <ScaleSlider label="数据" detail="学习经验" value={data} onChange={setData} color="mint" />
            <ScaleSlider label="算力" detail="练习次数" value={compute} onChange={setCompute} color="violet" />
          </div>
          <div className="capability-meter">
            <div className="meter-orbit"><i style={{ width: `${strength}%`, height: `${strength}%` }} /><b>{strength}</b><span>综合规模</span></div>
            <p>{strength < 45 ? "像一本见识有限、还没练熟的自动补全。" : strength < 70 ? "开始形成稳定的语言、知识与模式能力。" : "规模协调，复杂能力更可能涌现——但仍不等于真正理解。"}</p>
          </div>
        </div>

        <div className="reality-check">
          <p className="card-kicker">重要边界</p>
          <div className="limits">
            <div><span>01</span><b>会说 ≠ 知道</b><p>流畅是预测能力，不是真实性的保证，所以会“幻觉”。</p></div>
            <div><span>02</span><b>上下文 ≠ 长期记忆</b><p>对话窗口里的内容不会自动变成永久知识。</p></div>
            <div><span>03</span><b>推理 ≠ 人类思维</b><p>它能执行复杂模式，但内部机制和人的意识并不相同。</p></div>
            <div><span>04</span><b>对齐 ≠ 预训练</b><p>指令微调与人类反馈，让基础模型更会合作、更安全。</p></div>
          </div>
        </div>
      </section>

      <section className="finale reveal" data-chapter>
        <p className="eyebrow"><span /> 现在，把整条链路合起来</p>
        <h2>文字 <i>→</i> 词元 <i>→</i> 向量 <i>→</i><br />注意力 <i>→</i> 概率 <i>→</i> 新文字</h2>
        <p>所谓大模型，就是把这条链路用海量参数堆得更深，用海量文本预训练能力，再通过后训练塑造行为，然后一次一个词元地运行。</p>
        <a className="primary-button" href="#top">再看一遍 <span>↑</span></a>
      </section>

      <footer>
        <div className="brand"><span className="brand-mark" aria-hidden="true"><i /><i /><i /></span><span>Transformer Lab</span></div>
        <p>为好奇心而做 · 一张网页拆开大模型</p>
        <a href="#top">回到顶部 ↑</a>
      </footer>
    </main>
  );
}

function ChapterLabel({ number, label }: { number: string; label: string }) {
  return <div className="chapter-label"><span>{number}</span><i />{label}</div>;
}

function Insight({ children, dark = false }: { children: ReactNode; dark?: boolean }) {
  return <div className={`insight ${dark ? "dark-insight" : ""}`}><span>记住这一点</span><p>{children}</p></div>;
}

function ScaleSlider({ label, detail, value, onChange, color }: { label: string; detail: string; value: number; onChange: (value: number) => void; color: string }) {
  return (
    <label className={`scale-slider ${color}`}>
      <span><b>{label}</b><small>{detail}</small></span>
      <input type="range" min="12" max="100" value={value} onChange={(event) => onChange(Number(event.target.value))} />
      <output>{value}</output>
    </label>
  );
}
