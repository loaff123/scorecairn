import { solve, challenge } from "./engine.mjs";

self.onmessage = ({ data }) => {
  try {
    self.postMessage(data.joint ? { experiment: challenge(data.input) } : { report: solve(data.input) });
  } catch (e) {
    self.postMessage({ error: e.message });
  }
};
