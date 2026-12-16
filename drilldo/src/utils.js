// Fisher–Yates, shuffles in place
export function shuffle(array) {
  for (let i = array.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[array[i], array[j]] = [array[j], array[i]]
  }
  return array
}

export function downloadString(text, fileType, fileName) {
  const blob = new Blob([text], { type: fileType })
  const a = document.createElement('a')
  a.download = fileName
  a.href = URL.createObjectURL(blob)
  a.dataset.downloadurl = [fileType, a.download, a.href].join(':')
  a.style.display = 'none'
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  setTimeout(function () {
    URL.revokeObjectURL(a.href)
  }, 1500)
}

// a question's answers as a test shows them: shuffled, an order question never already in the
// right order (that would give the point away), multiple choice cut to max answers (0 = all)
// keeping at least one correct; typed (input) answers are the accepted values and a flashcard's
// are its solution, both stay as they are
export function shuffleAnswers(question, max = 0) {
  if (question.type === 'input' || question.type === 'flashcard') return
  shuffle(question.answers)
  if (question.type === 'order') {
    while (question.answers.length > 1 && question.answers.every((a, i) => a.order === i)) {
      shuffle(question.answers)
    }
    return // every step of an order question is needed, so no trimming
  }
  if (max > 0 && max < question.answers.length) {
    let kept = question.answers.slice(0, max)
    while (question.answers.some((a) => a.correct) && !kept.some((a) => a.correct)) {
      kept = shuffle([...question.answers]).slice(0, max)
    }
    question.answers = kept
  }
}
