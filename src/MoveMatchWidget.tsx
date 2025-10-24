import React, { useState, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  CalendarDays,
  Home,
  HelpCircle,
  ChevronRight,
  ChevronLeft,
  CheckCircle2,
  Info,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";

// -----------------------------------------------------------------------------
// MoveMatch – Advisory widget to recommend sales route: Traditional Agency,
// Modern Method of Auction (Iamsold), or Traditional Auction.
// Includes a user-adjustable preference slider that can sway the outcome.
// -----------------------------------------------------------------------------

// Types & Options ----------------------------------------------------------------
const REASONS = [
  { value: "upsizing", label: "Upsizing" },
  { value: "downsizing", label: "Downsizing" },
  { value: "relocation", label: "Relocation" },
  { value: "financial", label: "Financial reasons" },
  { value: "marital_split", label: "Marital split" },
  { value: "family_issues", label: "Family issues" },
  { value: "other", label: "Other" },
] as const;

const TIMEFRAMES = [
  { value: "asap", label: "ASAP (0–2 months)" },
  { value: "within3", label: "Within 3 months" },
  { value: "3to6", label: "3–6 months" },
  { value: "flexible", label: "Flexible" },
] as const;

type Reason = (typeof REASONS)[number]["value"];
type Timeframe = (typeof TIMEFRAMES)[number]["value"];

type Answers = {
  vacant?: boolean;
  reason?: Reason;
  timeframe?: Timeframe;
  onward?: boolean;
};

// Scoring Engine -----------------------------------------------------------------
// "preferenceBias" (0..100) lets the user influence weighting:
// 0  -> strongly PRICE (traditionalAgency)
// 50 -> balanced (no sway)
// 100-> strongly SPEED & CERTAINTY (traditionalAuction)
function scoreRoutes(a: Answers, preferenceBias: number = 50) {
  const scores = {
    traditionalAgency: 0,
    modernMethod: 0,
    traditionalAuction: 0,
  } as const;

  let s = { ...scores } as Record<keyof typeof scores, number>;
  const notes: Record<keyof typeof scores, string[]> = {
    traditionalAgency: [],
    modernMethod: [],
    traditionalAuction: [],
  };

  // Vacant property often suits auctions
  if (a.vacant === true) {
    s.traditionalAuction += 2;
    notes.traditionalAuction.push("Vacant property supports fast, unconditional sale.");
  }
  if (a.vacant === false) {
    s.modernMethod += 1;
    notes.modernMethod.push(
      "Occupied property can benefit from a defined yet slightly longer timeline (56 days)."
    );
  }

  // Timeframe urgency
  if (a.timeframe === "asap") {
    s.traditionalAuction += 3;
    notes.traditionalAuction.push(
      "ASAP timeline favours fastest route with legal commitment at auction."
    );
    s.modernMethod += 2;
    notes.modernMethod.push(
      "Modern Method offers speed + reservation security (approx. 56 days)."
    );
  } else if (a.timeframe === "within3") {
    s.modernMethod += 2;
    notes.modernMethod.push("Within 3 months aligns with Modern Method timescales.");
    s.traditionalAgency += 1;
    notes.traditionalAgency.push("Could still work with a motivated private treaty sale.");
  } else if (a.timeframe === "3to6") {
    s.traditionalAgency += 2;
    notes.traditionalAgency.push("3–6 months allows marketing for best price via private treaty.");
  } else if (a.timeframe === "flexible") {
    s.traditionalAgency += 3;
    notes.traditionalAgency.push("Flexible timeline suits traditional sale for maximum pool of buyers.");
  }

  // Onward purchase
  if (a.onward === true) {
    s.modernMethod += 2;
    notes.modernMethod.push(
      "Onward purchase benefits from reservation security while allowing mortgage buyers."
    );
    s.traditionalAgency += 1;
    notes.traditionalAgency.push("Traditional sale supports chains if you need to buy onward.");
  } else if (a.onward === false) {
    s.traditionalAuction += 1;
    notes.traditionalAuction.push("No onward chain simplifies auction completion.");
  }

  // Reason (includes new reasons)
  if (a.reason === "financial") {
    s.traditionalAuction += 2;
    notes.traditionalAuction.push("Financial motivation often prioritises speed/certainty of funds.");
    s.modernMethod += 1;
    notes.modernMethod.push("Modern Method can also deliver speed with commitment.");
  } else if (a.reason === "relocation") {
    s.modernMethod += 1;
    notes.modernMethod.push("Relocation often benefits from a defined completion window.");
  } else if (a.reason === "upsizing" || a.reason === "downsizing") {
    s.traditionalAgency += 1;
    notes.traditionalAgency.push("Lifestyle moves can favour broader marketing for best price.");
  } else if (a.reason === "marital_split" || a.reason === "family_issues") {
    s.traditionalAuction += 1;
    notes.traditionalAuction.push("Personal circumstances often create urgency, favouring faster routes like Auction.");
    s.modernMethod += 1;
    notes.modernMethod.push("Modern Method can also provide defined timelines and certainty in sensitive situations.");
  }

  // Preference sway ------------------------------------------------------------
  // Adjust scores based on what the user values most via the slider:
  // 0   → price focus (favors Traditional Estate Agency)
  // 50  → balanced
  // 100 → speed & certainty focus (favors Traditional Auction)
  const speedCertWeight = Math.min(Math.max(preferenceBias, 0), 100) / 100; // 0..1
  const priceWeight = 1 - speedCertWeight;

  // Weighted influence:
  // - Auction dominates at high speedCertWeight
  // - Agency dominates at high priceWeight
  // - Modern Method stays a consistent middle option that adapts to both
  s.traditionalAuction += 2.0 * speedCertWeight + 0.5 * (1 - speedCertWeight);
  s.modernMethod      += 1.5 * speedCertWeight + 1.0 * priceWeight;
  s.traditionalAgency += 3.0 * priceWeight + 0.5 * (1 - priceWeight);

  const ranked = (Object.keys(s) as (keyof typeof s)[])
    .map((k) => ({ key: k, score: s[k], notes: notes[k] }))
    .sort((a, b) => b.score - a.score);

  return { scores: s, ranked, weights: { speedCertWeight, priceWeight } };
}

// UI helpers --------------------------------------------------------------------
function Pill({ children }: { children: React.ReactNode }) {
  return (
    <span className="inline-flex items-center rounded-full border px-3 py-1 text-xs text-gray-500">
      {children}
    </span>
  );
}

function StepHeader({
  step,
  total,
  title,
  subtitle,
}: {
  step: number;
  total: number;
  title: string;
  subtitle?: string;
}) {
  const pct = Math.round((step / total) * 100);
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <Pill>
          Step {step} of {total}
        </Pill>
        <div className="w-40">
          <Progress value={pct} />
        </div>
      </div>
      <div>
        <h2 className="text-xl font-semibold tracking-tight">{title}</h2>
        {subtitle && <p className="text-sm text-gray-500 mt-1">{subtitle}</p>}
      </div>
    </div>
  );
}

function QuestionCard({ children }: { children: React.ReactNode }) {
  return (
    <Card className="shadow-sm border-gray-200">
      <CardContent className="p-6">{children}</CardContent>
    </Card>
  );
}

function ResultBadge({ label }: { label: string }) {
  return (
    <div className="inline-flex items-center gap-2 rounded-full bg-gray-100 px-3 py-1 text-gray-700 text-xs">
      <CheckCircle2 className="h-4 w-4" /> {label}
    </div>
  );
}

const fade = {
  initial: { opacity: 0, y: 8 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: -8 },
  transition: { duration: 0.2 },
};

// Main Component ----------------------------------------------------------------
export default function MoveMatchWidget() {
  const [step, setStep] = useState(0);
  const totalSteps = 4;
  const [answers, setAnswers] = useState<Answers>({});
  const [bias, setBias] = useState<number>(50); // preference slider 0..100

  const canContinue = useMemo(() => {
    if (step === 0) return answers.vacant !== undefined;
    if (step === 1) return !!answers.reason;
    if (step === 2) return !!answers.timeframe;
    if (step === 3) return answers.onward !== undefined;
    return false;
  }, [answers, step]);

  const { ranked, weights } = useMemo(() => scoreRoutes(answers, bias), [answers, bias]);
  const primary = ranked[0];
  const secondary = ranked[1];
  const tertiary = ranked[2];

  // Track primary recommendation changes for UX highlighting
  const [lastPrimary, setLastPrimary] = useState<string | null>(null);
  const [flashPrimary, setFlashPrimary] = useState(false);

  React.useEffect(() => {
    if (!primary?.key) return;
    if (lastPrimary !== primary.key) {
      setLastPrimary(primary.key);
      setFlashPrimary(true);
      const t = setTimeout(() => setFlashPrimary(false), 900);
      return () => clearTimeout(t);
    }
  }, [primary?.key, lastPrimary]);

  // Friendly label for bias intent (for explanatory copy under the slider)
  const biasIntent = bias <= 33 ? "price" : bias >= 67 ? "speed & certainty" : "a balance";
  const routeLabel: Record<string, string> = {
    traditionalAuction: "Traditional Auction",
    modernMethod: "Modern Method of Auction",
    traditionalAgency: "Traditional Estate Agency",
  };

  const reset = () => {
    setAnswers({});
    setStep(0);
    setBias(50);
  };

  return (
    <TooltipProvider>
      <div className="max-w-2xl mx-auto p-4 sm:p-6">
        <Card className="border-gray-200 shadow-sm">
          <CardHeader className="space-y-2">
            <div className="flex items-center gap-2">
              <Home className="h-5 w-5" />
              <CardTitle>MoveMatch</CardTitle>
            </div>
            <CardDescription>
              Tell us a little about your situation, and we’ll help you explore the selling options available — whether that’s through a Traditional Estate Agency, the Modern Method of Auction (Iamsold), or a Traditional Auction — so you can choose the path that’s right for you.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            {step < totalSteps ? (
              <div className="space-y-6">
                {/* Step 1 */}
                {step === 0 && (
                  <AnimatePresence mode="wait">
                    <motion.div key="q1" {...fade}>
                      <StepHeader
                        step={1}
                        total={totalSteps}
                        title="Is your property currently vacant?"
                        subtitle="Vacant homes can move faster through auction routes."
                      />
                      <QuestionCard>
                        <RadioGroup
                          className="grid grid-cols-2 gap-3"
                          value={answers.vacant === undefined ? undefined : answers.vacant ? "yes" : "no"}
                          onValueChange={(v) => setAnswers((p) => ({ ...p, vacant: v === "yes" }))}
                        >
                          <label htmlFor="vacant-yes" className="flex items-center gap-2 border rounded-xl p-4 cursor-pointer">
                            <RadioGroupItem value="yes" id="vacant-yes" />
                            <span>Yes</span>
                          </label>
                          <label htmlFor="vacant-no" className="flex items-center gap-2 border rounded-xl p-4 cursor-pointer">
                            <RadioGroupItem value="no" id="vacant-no" />
                            <span>No</span>
                          </label>
                        </RadioGroup>
                      </QuestionCard>
                    </motion.div>
                  </AnimatePresence>
                )}

                {/* Step 2 */}
                {step === 1 && (
                  <AnimatePresence mode="wait">
                    <motion.div key="q2" {...fade}>
                      <StepHeader
                        step={2}
                        total={totalSteps}
                        title="What's the reason for your move?"
                        subtitle="This helps us balance speed, certainty, and price."
                      />
                      <QuestionCard>
                        <RadioGroup
                          className="grid grid-cols-1 sm:grid-cols-2 gap-3"
                          value={answers.reason}
                          onValueChange={(v: any) => setAnswers((p) => ({ ...p, reason: v }))}
                        >
                          {REASONS.map((r) => (
                            <label key={r.value} htmlFor={`rsn-${r.value}`} className="flex items-center gap-2 border rounded-xl p-4 cursor-pointer">
                              <RadioGroupItem value={r.value} id={`rsn-${r.value}`} />
                              <span>{r.label}</span>
                            </label>
                          ))}
                        </RadioGroup>
                      </QuestionCard>
                    </motion.div>
                  </AnimatePresence>
                )}

                {/* Step 3 */}
                {step === 2 && (
                  <AnimatePresence mode="wait">
                    <motion.div key="q3" {...fade}>
                      <StepHeader
                        step={3}
                        total={totalSteps}
                        title="When would you like to have moved by?"
                        subtitle="If you're time-pressed, auction routes may suit better."
                      />
                      <QuestionCard>
                        <RadioGroup
                          className="grid grid-cols-1 sm:grid-cols-2 gap-3"
                          value={answers.timeframe}
                          onValueChange={(v: any) => setAnswers((p) => ({ ...p, timeframe: v }))}
                        >
                          {TIMEFRAMES.map((t) => (
                            <label key={t.value} htmlFor={`tf-${t.value}`} className="flex items-center gap-2 border rounded-xl p-4 cursor-pointer">
                              <RadioGroupItem value={t.value} id={`tf-${t.value}`} />
                              <span>{t.label}</span>
                            </label>
                          ))}
                        </RadioGroup>
                      </QuestionCard>
                    </motion.div>
                  </AnimatePresence>
                )}

                {/* Step 4 */}
                {step === 3 && (
                  <AnimatePresence mode="wait">
                    <motion.div key="q4" {...fade}>
                      <StepHeader
                        step={4}
                        total={totalSteps}
                        title="Will you have an onward purchase?"
                        subtitle="Buying onward often changes which route offers the best balance."
                      />
                      <QuestionCard>
                        <div className="flex items-center gap-2 text-sm text-gray-500 mb-3">
                          <HelpCircle className="h-4 w-4" />
                          <span>Onward purchase = you'll need to buy another property after selling.</span>
                        </div>
                        <RadioGroup
                          className="grid grid-cols-2 gap-3"
                          value={answers.onward === undefined ? undefined : answers.onward ? "yes" : "no"}
                          onValueChange={(v) => setAnswers((p) => ({ ...p, onward: v === "yes" }))}
                        >
                          <label htmlFor="onward-yes" className="flex items-center gap-2 border rounded-xl p-4 cursor-pointer">
                            <RadioGroupItem value="yes" id="onward-yes" />
                            <span>Yes</span>
                          </label>
                          <label htmlFor="onward-no" className="flex items-center gap-2 border rounded-xl p-4 cursor-pointer">
                            <RadioGroupItem value="no" id="onward-no" />
                            <span>No</span>
                          </label>
                        </RadioGroup>
                      </QuestionCard>
                    </motion.div>
                  </AnimatePresence>
                )}

                {/* Navigation */}
                <div className="flex items-center justify-between">
                  <Button variant="outline" onClick={() => (step > 0 ? setStep((s) => s - 1) : reset())}>
                    {step > 0 ? (
                      <div className="inline-flex items-center gap-2"><ChevronLeft className="h-4 w-4" /> Back</div>
                    ) : (
                      "Reset"
                    )}
                  </Button>

                  <Button disabled={!canContinue} onClick={() => setStep((s) => Math.min(s + 1, totalSteps))}>
                    {step === totalSteps - 1 ? (
                      <div className="inline-flex items-center gap-2">See my options <ChevronRight className="h-4 w-4" /></div>
                    ) : (
                      <div className="inline-flex items-center gap-2">Next <ChevronRight className="h-4 w-4" /></div>
                    )}
                  </Button>
                </div>
              </div>
            ) : (
              // Results
              <AnimatePresence mode="wait">
                <motion.div key="results" {...fade} className="space-y-6">
                  <div className="flex flex-wrap items-center gap-2">
                    <ResultBadge label="Your tailored options" />
                    <Pill>
                      <CalendarDays className="h-4 w-4 mr-1" />
                      {TIMEFRAMES.find((t) => t.value === answers.timeframe)?.label || "Timeline not set"}
                    </Pill>
                    <Pill>{answers.vacant ? "Vacant property" : "Occupied property"}</Pill>
                    <Pill>{answers.onward ? "With onward purchase" : "No onward purchase"}</Pill>
                  </div>

                  {/* Preference slider */}
                  <QuestionCard>
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-medium">Adjust priority</span>
                        <span className="text-xs text-gray-500">
                          Price focus ← {bias}% → Speed & Certainty
                        </span>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={100}
                        value={bias}
                        onChange={(e) => setBias(parseInt(e.target.value))}
                        className="w-full"
                        aria-label="Adjust priority between price and speed/security"
                      />
                      <div className="flex justify-between text-[11px] text-gray-500">
                        <span>Price</span>
                        <span>Balanced</span>
                        <span>Speed & Certainty</span>
                      </div>
                      <div className="text-[11px] text-gray-500">
                        Current sway → speed/certainty {(weights.speedCertWeight * 100).toFixed(0)}% · price {(weights.priceWeight * 100).toFixed(0)}%
                      </div>
                      <div className="text-sm text-gray-600">
                        Because you’ve prioritised <span className="font-medium text-gray-900">{biasIntent}</span>, we’re leaning towards <span className="font-medium text-gray-900">{routeLabel[primary?.key || ""] || "the best match"}</span> right now.
                      </div>
                    </div>
                  </QuestionCard>

                  {/* Primary recommendation */}
                  <motion.div key={primary?.key || "primary"} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25 }}>
                    <Card className={`border-gray-300 ${flashPrimary ? "ring-2 ring-gray-300" : ""}`}>
                      <CardHeader>
                        <div className="flex items-center justify-between">
                          <CardTitle className="text-lg">Top recommendation</CardTitle>
                          <div className="text-xs text-gray-500">Based on your answers {bias !== 50 ? "+ your slider preference" : ""}</div>
                        </div>
                        <CardDescription className="mt-2">
                          {primary?.key === "traditionalAuction" && (
                            <span>
                              <strong>Traditional Auction:</strong> Fastest route with legal commitment on the day; ideal for speed and certainty.
                            </span>
                          )}
                          {primary?.key === "modernMethod" && (
                            <span>
                              <strong>Modern Method of Auction (Iamsold):</strong> Speed + security via reservation (typically ~56 days to complete), suitable for mortgage buyers.
                            </span>
                          )}
                          {primary?.key === "traditionalAgency" && (
                            <span>
                              <strong>Traditional Estate Agency:</strong> Broad marketing to maximise price with a flexible timeline.
                            </span>
                          )}
                        </CardDescription>
                      </CardHeader>
                      <CardContent className="space-y-3">
                        <ul className="list-disc pl-5 text-sm text-gray-600">
                          {primary?.notes?.map((n: string, i: number) => (
                            <li key={i}>{n}</li>
                          ))}
                        </ul>
                      </CardContent>
                      <CardFooter className="flex items-center gap-3">
                        <Button onClick={reset} variant="outline">Start again</Button>
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <Button variant="ghost" size="icon" aria-label="Learn more">
                              <Info className="h-4 w-4" />
                            </Button>
                          </TooltipTrigger>
                          <TooltipContent>
                            <p>We'll walk you through fees, timelines, and next steps.</p>
                          </TooltipContent>
                        </Tooltip>
                      </CardFooter>
                    </Card>
                  </motion.div>

                  {/* Alternatives */}
                  <div className="grid gap-4 sm:grid-cols-2">
                    {[secondary, tertiary].filter(Boolean).map((opt, idx) => (
                      <Card key={idx} className="shadow-sm">
                        <CardHeader>
                          <CardTitle className="text-base">Alternative option</CardTitle>
                          <CardDescription>
                            {opt?.key === "traditionalAuction" && (
                              <span><strong>Traditional Auction:</strong> Fastest and most certain once the hammer falls.</span>
                            )}
                            {opt?.key === "modernMethod" && (
                              <span><strong>Modern Method of Auction (Iamsold):</strong> Reservation secures buyer commitment with broader buyer pool.</span>
                            )}
                            {opt?.key === "traditionalAgency" && (
                              <span><strong>Traditional Estate Agency:</strong> Maximise price potential with a flexible timeline.</span>
                            )}
                          </CardDescription>
                        </CardHeader>
                        <CardContent>
                          <ul className="list-disc pl-5 text-sm text-gray-600">
                            {opt?.notes?.map((n: string, i: number) => (
                              <li key={i}>{n}</li>
                            ))}
                          </ul>
                        </CardContent>
                        <CardFooter>
                          <Button variant="outline" className="ml-auto">Learn more</Button>
                        </CardFooter>
                      </Card>
                    ))}
                  </div>

                  <div className="text-xs text-gray-500">
                    This guidance is informational and not financial/legal advice. Exact timelines/fees vary by property and market conditions.
                  </div>
                </motion.div>
              </AnimatePresence>
            )}
          </CardContent>
        </Card>
      </div>
    </TooltipProvider>
  );
}