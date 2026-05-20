# POP 2021 Exam Drill

A static 50-item randomized multiple-choice exam site based only on the Revised PNP Operational Procedures (POP) 2021 manual.

Open `index.html` in a browser to use it. Retaking the exam draws another randomized 50-question set from the 335-item bank in `questions.js`, including the added 60 easy, 60 medium, and 60 hard POP 2021 questions.

Rules implemented:

- 50 questions per attempt
- A, B, C, and D answer choices
- Passing score: 45 out of 50
- Auto-finish when the taker reaches 45 correct answers before item 50
- Auto-finish when passing is no longer mathematically reachable
