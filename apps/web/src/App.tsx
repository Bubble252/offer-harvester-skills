import { FormEvent, useEffect, useMemo, useState } from "react";
import { OfferHarvesterBrowserClient } from "@offer-harvester/skills/browser";

type Language = "en" | "zh";
type RunMode = "demo" | "host";
type SkillId =
  | "contact-email-coach"
  | "advisor-due-diligence"
  | "recommendation-letter-helper";

type Candidate = {
  skill_id: SkillId;
  candidate_status: "candidate" | "needs_review" | "blocked";
  no_send: true;
  requires_user_confirmation: true;
  risk_tags: string[];
  evidence_refs: string[];
  output: Record<string, unknown>;
};

type SkillConfig = {
  id: SkillId;
  name: Record<Language, string>;
  short: Record<Language, string>;
  modeOptions: string[];
  fields: Array<{
    name: string;
    label: Record<Language, string>;
    placeholder: Record<Language, string>;
  }>;
  defaults: Record<string, string>;
};

const skillConfigs: SkillConfig[] = [
  {
    id: "contact-email-coach",
    name: { en: "Contact Email Coach", zh: "套磁信教练" },
    short: { en: "Draft and review", zh: "起草与审查" },
    modeOptions: ["new", "revise"],
    fields: [
      {
        name: "target_id",
        label: { en: "Target ID", zh: "申请目标 ID" },
        placeholder: { en: "target_demo", zh: "target_demo" },
      },
      {
        name: "advisor_id",
        label: { en: "Advisor ID", zh: "导师 ID" },
        placeholder: { en: "advisor_demo", zh: "advisor_demo" },
      },
      {
        name: "notes",
        label: { en: "Context notes", zh: "补充背景" },
        placeholder: {
          en: "Research overlap, constraints, or revision goal.",
          zh: "研究契合点、限制条件或改写目标。",
        },
      },
    ],
    defaults: {
      target_id: "target_demo",
      advisor_id: "advisor_demo",
      mode: "new",
      notes: "Trustworthy AI research overlap.",
    },
  },
  {
    id: "advisor-due-diligence",
    name: { en: "Advisor Due Diligence", zh: "导师尽调" },
    short: { en: "Evidence and risk", zh: "证据与风险" },
    modeOptions: ["standard", "contacting", "compare"],
    fields: [
      {
        name: "advisor_id",
        label: { en: "Advisor ID", zh: "导师 ID" },
        placeholder: { en: "advisor_demo", zh: "advisor_demo" },
      },
      {
        name: "target_id",
        label: { en: "Target ID", zh: "申请目标 ID" },
        placeholder: { en: "target_demo", zh: "target_demo" },
      },
      {
        name: "notes",
        label: { en: "Focus", zh: "重点关注项" },
        placeholder: {
          en: "Funding, mentoring style, publication fit.",
          zh: "经费、指导风格、论文方向契合度。",
        },
      },
    ],
    defaults: {
      target_id: "target_demo",
      advisor_id: "advisor_demo",
      mode: "standard",
      notes: "Check official sources before outreach.",
    },
  },
  {
    id: "recommendation-letter-helper",
    name: { en: "Recommendation Letter Helper", zh: "推荐信助手" },
    short: { en: "Request and evidence packet", zh: "请求与事实素材包" },
    modeOptions: ["request_and_packet", "packet_only"],
    fields: [
      {
        name: "target_id",
        label: { en: "Target ID", zh: "申请目标 ID" },
        placeholder: { en: "target_demo", zh: "target_demo" },
      },
      {
        name: "recommender_name",
        label: { en: "Recommender", zh: "推荐人" },
        placeholder: { en: "Professor Example", zh: "示例教授" },
      },
      {
        name: "relationship",
        label: { en: "Relationship", zh: "关系" },
        placeholder: { en: "Course instructor", zh: "课程任课教师" },
      },
      {
        name: "notes",
        label: { en: "Evidence focus", zh: "素材重点" },
        placeholder: {
          en: "Projects and verifiable achievements.",
          zh: "项目经历和可验证成果。",
        },
      },
    ],
    defaults: {
      target_id: "target_demo",
      recommender_name: "Professor Example",
      relationship: "Course instructor",
      mode: "request_and_packet",
      notes: "Use only confirmed achievements.",
    },
  },
];

const copy = {
  en: {
    demo: "Demo",
    host: "Host",
    context: "Context",
    strategy: "Strategy",
    candidate: "Candidate",
    review: "Review",
    mode: "Mode",
    runDemo: "Create demo candidate",
    runHost: "Run with host",
    settings: "Host connection",
    hostUrl: "Offer Harvester URL",
    token: "Plugin token",
    save: "Save URL",
    clear: "Clear local draft",
    copy: "Copy",
    download: "Download",
    output: "Candidate output",
    risk: "Review gates",
    evidence: "Evidence references",
    noOutput: "Run a demo or connect an approved Offer Harvester host.",
    noSend: "No send",
    confirmation: "User confirmation required",
    localOnly: "Drafts stay in this browser unless you explicitly run Host mode.",
    running: "Running...",
    copied: "Copied",
    required: "Target and advisor/recommender context must be filled in.",
  },
  zh: {
    demo: "演示",
    host: "宿主",
    context: "上下文",
    strategy: "策略",
    candidate: "候选稿",
    review: "审查与导出",
    mode: "模式",
    runDemo: "生成演示候选稿",
    runHost: "调用宿主",
    settings: "宿主连接",
    hostUrl: "Offer Harvester 地址",
    token: "插件令牌",
    save: "保存地址",
    clear: "清除本地草稿",
    copy: "复制",
    download: "下载",
    output: "候选输出",
    risk: "复核门槛",
    evidence: "证据引用",
    noOutput: "生成演示候选稿，或连接已授权的 Offer Harvester 宿主。",
    noSend: "不发送",
    confirmation: "需要用户确认",
    localOnly: "草稿只保留在当前浏览器，除非你明确使用宿主模式。",
    running: "执行中...",
    copied: "已复制",
    required: "请填写申请目标和导师或推荐人上下文。",
  },
} as const;

function initialForm(skill: SkillConfig) {
  return { ...skill.defaults };
}

function makeDemoCandidate(skill: SkillConfig, form: Record<string, string>): Candidate {
  const summary =
    skill.id === "contact-email-coach"
      ? `Subject: Prospective applicant interested in ${form.notes || "your research"}\n\nDear Professor,\n\nI am preparing an application to ${form.target_id || "this target"}. I would value the opportunity to discuss the evidence-backed overlap between my work and your group.\n\nBest regards,`
      : skill.id === "advisor-due-diligence"
        ? `Evidence review for ${form.advisor_id || "advisor"}\n\n- Verify current affiliation and recruiting status from official sources.\n- Separate official facts from community impressions.\n- Escalate missing mentoring and funding evidence for user review.`
        : `Recommendation request candidate for ${form.recommender_name || "recommender"}\n\nPlease consider whether you can comment on my confirmed work in ${form.relationship || "our shared context"}. The attached packet should be reviewed and revised by the recommender before any submission.`;
  return {
    skill_id: skill.id,
    candidate_status: "candidate",
    no_send: true,
    requires_user_confirmation: true,
    risk_tags: ["synthetic_demo", "unconfirmed_context"],
    evidence_refs: ["demo://confirmed-facts-required"],
    output: {
      title: skill.name.en,
      text: summary,
      input_snapshot: form,
    },
  };
}

function storageKey(skillId: SkillId) {
  return `offer-harvester-skills:${skillId}:draft`;
}

function App() {
  const [language, setLanguage] = useState<Language>("zh");
  const [runMode, setRunMode] = useState<RunMode>("demo");
  const [activeId, setActiveId] = useState<SkillId>("contact-email-coach");
  const active = skillConfigs.find((skill) => skill.id === activeId)!;
  const [form, setForm] = useState<Record<string, string>>(() => initialForm(active));
  const [candidate, setCandidate] = useState<Candidate | null>(null);
  const [baseUrl, setBaseUrl] = useState(
    () => window.localStorage.getItem("offer-harvester-skills:base-url") || "http://127.0.0.1:8000",
  );
  const [token, setToken] = useState("");
  const [message, setMessage] = useState("");
  const [running, setRunning] = useState(false);
  const text = copy[language];

  useEffect(() => {
    const saved = window.localStorage.getItem(storageKey(active.id));
    setForm(saved ? JSON.parse(saved) : initialForm(active));
    setCandidate(null);
    setMessage("");
  }, [active]);

  useEffect(() => {
    window.localStorage.setItem(storageKey(active.id), JSON.stringify(form));
  }, [active.id, form]);

  const renderedOutput = useMemo(() => {
    if (!candidate) {
      return "";
    }
    const outputText = candidate.output.text;
    return typeof outputText === "string" ? outputText : JSON.stringify(candidate.output, null, 2);
  }, [candidate]);

  function selectSkill(skill: SkillConfig) {
    setActiveId(skill.id);
  }

  function updateField(name: string, value: string) {
    setForm((current) => ({ ...current, [name]: value }));
  }

  async function run(event: FormEvent) {
    event.preventDefault();
    const contextValue =
      active.id === "recommendation-letter-helper"
        ? form.recommender_name
        : form.advisor_id;
    if (!form.target_id || !contextValue) {
      setMessage(text.required);
      return;
    }
    setRunning(true);
    setMessage("");
    try {
      if (runMode === "demo") {
        setCandidate(makeDemoCandidate(active, form));
      } else {
        const client = new OfferHarvesterBrowserClient({ baseUrl, token });
        const result = (await client.runSkill(active.id, form)) as Candidate;
        setCandidate(result);
      }
    } catch (error) {
      setCandidate(null);
      setMessage(error instanceof Error ? error.message : String(error));
    } finally {
      setRunning(false);
    }
  }

  function saveBaseUrl() {
    window.localStorage.setItem("offer-harvester-skills:base-url", baseUrl);
    setMessage(language === "zh" ? "已保存本地宿主地址。" : "Host URL saved locally.");
  }

  async function copyOutput() {
    if (!renderedOutput) {
      return;
    }
    await navigator.clipboard.writeText(renderedOutput);
    setMessage(text.copied);
  }

  function downloadOutput() {
    if (!candidate) {
      return;
    }
    const blob = new Blob([renderedOutput], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `${candidate.skill_id}-candidate.md`;
    anchor.click();
    URL.revokeObjectURL(url);
  }

  function clearDraft() {
    window.localStorage.removeItem(storageKey(active.id));
    setForm(initialForm(active));
    setCandidate(null);
    setMessage("");
  }

  return (
    <main className="app-shell">
      <header className="topbar">
        <div className="brand">
          <img src="/offer-harvester-logo.png" alt="" width="42" height="42" />
          <div>
            <strong>Offer Harvester</strong>
            <span>Skills</span>
          </div>
        </div>
        <div className="toolbar">
          <div className="segmented" aria-label="Run mode">
            <button className={runMode === "demo" ? "selected" : ""} onClick={() => setRunMode("demo")}>
              {text.demo}
            </button>
            <button className={runMode === "host" ? "selected" : ""} onClick={() => setRunMode("host")}>
              {text.host}
            </button>
          </div>
          <div className="segmented" aria-label="Language">
            <button className={language === "zh" ? "selected" : ""} onClick={() => setLanguage("zh")}>
              中文
            </button>
            <button className={language === "en" ? "selected" : ""} onClick={() => setLanguage("en")}>
              EN
            </button>
          </div>
        </div>
      </header>

      <section className="skill-tabs" aria-label="Skills">
        {skillConfigs.map((skill) => (
          <button
            key={skill.id}
            className={skill.id === active.id ? "skill-tab active" : "skill-tab"}
            onClick={() => selectSkill(skill)}
          >
            <strong>{skill.name[language]}</strong>
            <span>{skill.short[language]}</span>
          </button>
        ))}
      </section>

      <section className="workflow" aria-label="Workflow state">
        {[text.context, text.strategy, text.candidate, text.review].map((label, index) => (
          <div className={index < 2 || candidate ? "workflow-step done" : "workflow-step"} key={label}>
            <span>{index + 1}</span>
            {label}
          </div>
        ))}
      </section>

      <div className="workspace">
        <form className="form-panel" onSubmit={run}>
          <div className="panel-heading">
            <div>
              <h1>{active.name[language]}</h1>
              <p>{text.localOnly}</p>
            </div>
            <div className="boundary-badges">
              <span>{text.noSend}</span>
              <span>{text.confirmation}</span>
            </div>
          </div>

          <label>
            <span>{text.mode}</span>
            <select value={form.mode || active.modeOptions[0]} onChange={(event) => updateField("mode", event.target.value)}>
              {active.modeOptions.map((mode) => (
                <option value={mode} key={mode}>
                  {mode}
                </option>
              ))}
            </select>
          </label>

          {active.fields.map((field) => (
            <label key={field.name}>
              <span>{field.label[language]}</span>
              {field.name === "notes" ? (
                <textarea
                  value={form[field.name] || ""}
                  placeholder={field.placeholder[language]}
                  onChange={(event) => updateField(field.name, event.target.value)}
                  rows={5}
                />
              ) : (
                <input
                  value={form[field.name] || ""}
                  placeholder={field.placeholder[language]}
                  onChange={(event) => updateField(field.name, event.target.value)}
                />
              )}
            </label>
          ))}

          <div className="form-actions">
            <button className="primary" type="submit" disabled={running}>
              {running ? text.running : runMode === "demo" ? text.runDemo : text.runHost}
            </button>
            <button className="secondary" type="button" onClick={clearDraft}>
              {text.clear}
            </button>
          </div>

          {runMode === "host" && (
            <details className="host-settings" open>
              <summary>{text.settings}</summary>
              <label>
                <span>{text.hostUrl}</span>
                <input value={baseUrl} onChange={(event) => setBaseUrl(event.target.value)} />
              </label>
              <label>
                <span>{text.token}</span>
                <input
                  type="password"
                  autoComplete="off"
                  value={token}
                  onChange={(event) => setToken(event.target.value)}
                />
              </label>
              <button className="secondary" type="button" onClick={saveBaseUrl}>
                {text.save}
              </button>
            </details>
          )}
          {message && <p className="message" role="status">{message}</p>}
        </form>

        <section className="output-panel" aria-live="polite">
          <div className="panel-heading">
            <div>
              <h2>{text.output}</h2>
              <p>{candidate ? candidate.candidate_status : text.noOutput}</p>
            </div>
            {candidate && (
              <div className="output-actions">
                <button className="secondary" onClick={copyOutput}>{text.copy}</button>
                <button className="secondary" onClick={downloadOutput}>{text.download}</button>
              </div>
            )}
          </div>

          {candidate ? (
            <>
              <pre>{renderedOutput}</pre>
              <div className="output-meta">
                <div>
                  <h3>{text.risk}</h3>
                  <ul>{candidate.risk_tags.map((tag) => <li key={tag}>{tag}</li>)}</ul>
                </div>
                <div>
                  <h3>{text.evidence}</h3>
                  <ul>{candidate.evidence_refs.map((ref) => <li key={ref}>{ref}</li>)}</ul>
                </div>
              </div>
            </>
          ) : (
            <div className="empty-state">{text.noOutput}</div>
          )}
        </section>
      </div>
    </main>
  );
}

export default App;
