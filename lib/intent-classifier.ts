import BayesClassifier from "natural/lib/natural/classifiers/bayes_classifier.js";

type ModelIntent = "check_time" | "open_app" | "help" | "other";

export type ClassifiedIntent = {
  intent: "check_time" | "open_app" | "help" | "unknown";
  confidence: number;
};

type TrainingSet = Record<ModelIntent, string[]>;

// The deep import keeps the Vercel function bundle focused on the classifier.
const TRAINING_SET: TrainingSet = {
  check_time: [
    "what time is it",
    "what is the time",
    "what's the time",
    "tell me the current time",
    "check the time",
    "current time please",
    "can you tell me what time it is",
    "what's the local time",
    "give me the time",
    "time now",
    "what hour is it",
    "show me the current time",
    "please check the clock",
    "how late is it",
    "what time is it right now",
    "tell me what time it is where I am",
    "do you know the current time",
    "could you tell me the time in Bihar",
    "read the time",
    "what's the time right now",
    "what time do we have",
    "can I know the time",
    "tell me what the clock says",
    "what is my local time",
  ],
  open_app: [
    "open gmail",
    "launch youtube",
    "open the calendar app",
    "can you open spotify",
    "start google maps",
    "please launch notion",
    "open the github app",
    "launch calculator",
    "open an app",
    "start an application",
    "could you open google calendar",
    "open google mail",
    "please open the youtube app",
    "open maps for me",
    "start the spotify app",
    "open my calendar",
    "launch the web app",
    "open an app for me",
    "could you launch the calculator",
    "open github please",
    "can you launch gmail",
    "open notepad",
    "open firefox",
    "launch outlook",
    "start chrome",
    "open photos",
    "open application",
    "please open an app",
    "go to gmail",
    "open an application for me",
    "launch the application",
    "navigate to the calendar",
    "take me to youtube",
    "start the app for me",
    "could you start up an application",
  ],
  help: [
    "help",
    "what can you do",
    "what commands are available",
    "how can you help me",
    "show me some example commands",
    "tell me your capabilities",
    "what are your features",
    "list available commands",
    "how do I use this assistant",
    "what can you do for me",
    "give me examples",
    "I need help",
    "what requests do you understand",
    "what can I ask you",
    "explain your commands",
    "show your help",
    "what are you capable of",
    "how does this work",
    "what are your abilities",
    "show me what you can do",
    "what do you do",
    "tell me how to use you",
    "list your supported actions",
    "show the help menu",
    "what can you do",
    "what can you do for me",
    "tell me what you can do",
    "show me what you can do",
    "what can I ask you",
    "what can I ask",
    "what commands can you handle",
    "what commands do you support",
    "show me your commands",
    "help me with commands",
    "please help me",
    "how do I get help",
    "give me command examples",
    "list the things you can do",
    "show me available features",
    "what does this assistant do",
    "what requests can you handle",
    "help please",
    "list your abilities",
  ],
  other: [
    "what is the weather",
    "tell me a joke",
    "set an alarm",
    "what is the date",
    "play some jazz",
    "who is the president",
    "turn on the lights",
    "send an email",
    "how are you",
    "search the web",
    "tell me a story",
    "make a note",
    "how warm is it outside",
    "will it rain today",
    "what is the temperature",
    "write a poem",
    "calculate two plus two",
    "stop",
    "cancel",
    "who won the game",
    "remind me tomorrow",
    "turn off the lamp",
    "tell me a fact",
    "what day is it",
    "translate this sentence",
    "define assistant",
    "how far is the moon",
    "what's new",
    "thank you",
    "good morning",
    "send a text message",
    "play music",
    "find a nearby restaurant",
    "set a timer for ten minutes",
    "what is the capital of France",
    "hello there",
  ],
};

const MIN_CONFIDENCE = 0.55;
const classifier = new BayesClassifier();

for (const [intent, examples] of Object.entries(TRAINING_SET) as [ModelIntent, string[]][]) {
  for (const example of examples) classifier.addDocument(example, intent);
}
classifier.train();

export function classifyIntent(text: string): ClassifiedIntent {
  const rankings = classifier.getClassifications(text);
  const totalScore = rankings.reduce((sum, item) => sum + item.value, 0);
  const top = rankings[0];

  if (!top || !Number.isFinite(totalScore) || totalScore <= 0) {
    return { intent: "unknown", confidence: 0 };
  }

  const confidence = top.value / totalScore;
  const acceptedIntents = new Set(["check_time", "open_app", "help"]);
  if (
    top.label === "other" ||
    !acceptedIntents.has(top.label) ||
    !Number.isFinite(confidence) ||
    confidence < MIN_CONFIDENCE
  ) {
    return { intent: "unknown", confidence: Number.isFinite(confidence) ? confidence : 0 };
  }

  return {
    intent: top.label as ClassifiedIntent["intent"],
    confidence,
  };
}
