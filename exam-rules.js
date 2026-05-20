window.POP_EXAM_RULES = {
  examLength: 50,
  passingScore: 45,
  outcome(score, answered) {
    if (score >= this.passingScore && answered < this.examLength) return "early-pass";
    if (answered >= this.examLength) return score >= this.passingScore ? "pass" : "fail";
    if (score + (this.examLength - answered) < this.passingScore) return "early-fail";
    return null;
  }
};
