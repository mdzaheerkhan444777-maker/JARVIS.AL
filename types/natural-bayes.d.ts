// The model imports Natural's classifier implementation directly to avoid
// pulling unrelated NLP modules into the Vercel function bundle.
declare module "natural/lib/natural/classifiers/bayes_classifier.js" {
  import type { BayesClassifier as NaturalBayesClassifier } from "natural";

  const BayesClassifier: new () => NaturalBayesClassifier;
  export default BayesClassifier;
}
