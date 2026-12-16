import { Model } from 'pinia-orm'
import AnswerModel from './answer'

export default class QuestionModel extends Model {
  static entity = 'questions'
  static fields() {
    return {
      id: this.uid(),
      number: this.number(1),
      question: this.string(''),
      image: this.string(''),
      explanation: this.string(''),
      explanationImage: this.string(''), // data URL or link, shown with the explanation
      type: this.string('multi'), // 'multi' | 'single' | 'order' | 'input' | 'flashcard', see TYPES in questionSet.js
      grading: this.string('absolute'), // order questions only, see GRADINGS
      category: this.string(''), // '' = no category
      answers: this.hasMany(AnswerModel, 'questionId'),
      // typed answers of an input question in a test, { field label: text }; replaced, never mutated
      responses: this.attr({}),
      rating: this.attr(null), // flashcard self-assessment in a test or practice, see FlashcardComponent
      showResults: this.boolean(false),
      numCorrect: this.number(0),
      numIncorrect: this.number(0),
    }
  }
  static piniaOptions = {
    persist: true,
  }
}
