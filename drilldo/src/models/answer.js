import { Model } from 'pinia-orm'

export default class AnswerModel extends Model {
  static entity = 'answers'
  static fields() {
    return {
      id: this.uid(),
      questionId: this.attr(null),
      text: this.string(''),
      correct: this.boolean(false),
      order: this.number(0), // position in the correct order (order questions), file order otherwise
      label: this.string(''), // input questions: the field this answer belongs to, '' = the only one
      tolerance: this.number(0), // input questions: allowed error, in the answer's unit
      isSelected: this.boolean(false),
    }
  }
  static piniaOptions = {
    persist: true,
  }
}
