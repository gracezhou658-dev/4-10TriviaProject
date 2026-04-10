import { useMemo, useState } from 'react'
import { Alert, Badge, Button, Card, Col, Container, Form, Row, Spinner } from 'react-bootstrap'
import { decode } from 'he'
import './App.css'

const CATEGORIES = [
  { label: 'Any', value: '' },
  { label: 'General', value: '9' },
  { label: 'Film', value: '11' },
  { label: 'Music', value: '12' },
  { label: 'Nature', value: '17' },
  { label: 'Computers', value: '18' },
  { label: 'Math', value: '19' },
  { label: 'Sport', value: '21' },
  { label: 'Geography', value: '22' },
  { label: 'History', value: '23' },
]

const DEFAULT_QUESTION_COUNT = 5

function shuffleArray(values) {
  const copy = [...values]
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1))
    const temp = copy[i]
    copy[i] = copy[j]
    copy[j] = temp
  }
  return copy
}

function App() {
  const [questionCountInput, setQuestionCountInput] = useState(DEFAULT_QUESTION_COUNT)
  const [selectedCategory, setSelectedCategory] = useState('')
  const [questions, setQuestions] = useState([])
  const [selectedAnswers, setSelectedAnswers] = useState({})
  const [loading, setLoading] = useState(false)
  const [errorMessage, setErrorMessage] = useState('')

  const answeredCount = Object.keys(selectedAnswers).length
  const allAnswered = questions.length > 0 && answeredCount === questions.length

  const correctCount = useMemo(
    () =>
      questions.reduce((total, question) => {
        if (selectedAnswers[question.id] === question.correctAnswer) {
          return total + 1
        }
        return total
      }, 0),
    [questions, selectedAnswers],
  )

  const fetchQuestions = async () => {
    const parsedCount = Number(questionCountInput)

    if (!Number.isInteger(parsedCount) || parsedCount <= 0) {
      setErrorMessage('Please enter a question amount greater than 0.')
      setQuestions([])
      setSelectedAnswers({})
      return
    }

    setLoading(true)
    setErrorMessage('')

    try {
      const params = new URLSearchParams({ amount: String(parsedCount), type: 'multiple' })
      const categoryValue = String(selectedCategory).trim()
      if (categoryValue !== '') {
        params.set('category', categoryValue)
      }
      const response = await fetch(`https://opentdb.com/api.php?${params.toString()}`)
      if (!response.ok) {
        throw new Error('Request failed. Please try again.')
      }
      const data = await response.json()

      if (data?.response_code === 1) {
        throw new Error('Not enough questions for this request. Try fewer questions or Any Category.')
      }
      if (data?.response_code && data.response_code !== 0) {
        throw new Error('Trivia API returned an error. Please try again.')
      }

      const apiQuestions = data.results
      if (!Array.isArray(apiQuestions) || apiQuestions.length === 0) {
        setErrorMessage('No questions were returned. Try a different category or amount.')
        setQuestions([])
        setSelectedAnswers({})
        return
      }

      const normalized = apiQuestions.map((question, index) => ({
        id: `${index}-${question.question}`,
        question: decode(question.question ?? ''),
        correctAnswer: decode(question.correct_answer ?? ''),
        incorrectAnswers: (question.incorrect_answers ?? []).map((answer) => decode(answer)),
        answers: shuffleArray([
          decode(question.correct_answer ?? ''),
          ...(question.incorrect_answers ?? []).map((answer) => decode(answer)),
        ]),
      }))

      setQuestions(normalized)
      setSelectedAnswers({})
    } catch (error) {
      setErrorMessage(error.message || 'Something went wrong while loading questions.')
      setQuestions([])
      setSelectedAnswers({})
    } finally {
      setLoading(false)
    }
  }

  const handleAnswerSelect = (questionId, answer) => {
    setSelectedAnswers((current) => {
      if (current[questionId]) {
        return current
      }
      return { ...current, [questionId]: answer }
    })
  }

  return (
    <Container className="app-wrapper py-4">
      <h1 className="mb-2">Trivia Quiz</h1>
      <Card className="mb-4 simple-card">
        <Card.Body>
          <Row className="g-3 align-items-end">
            <Col xs={12} md={4}>
              <Form.Label htmlFor="questionCount">Question amount</Form.Label>
              <Form.Control
                id="questionCount"
                type="number"
                min="1"
                value={questionCountInput}
                onChange={(event) => setQuestionCountInput(event.target.value)}
              />
            </Col>
            <Col xs={12} md={5}>
              <Form.Label htmlFor="categorySelect">Category</Form.Label>
              <Form.Select
                id="categorySelect"
                value={selectedCategory}
                onChange={(event) => setSelectedCategory(event.target.value)}
              >
                {CATEGORIES.map((category) => (
                  <option key={category.value || 'any'} value={category.value}>
                    {category.label}
                  </option>
                ))}
              </Form.Select>
            </Col>
            <Col xs={12} md={3}>
              <Button
                variant="dark"
                className="w-100"
                onClick={fetchQuestions}
                disabled={loading || (!allAnswered && questions.length > 0)}
              >
                {loading ? (
                  <>
                    <Spinner size="sm" className="me-2" />
                    Loading...
                  </>
                ) : (
                  'Load Questions'
                )}
              </Button>
            </Col>
          </Row>
        </Card.Body>
      </Card>
      {!allAnswered && questions.length > 0 ? (
        <p className="text-muted small mb-4">Answer all current questions before loading more.</p>
      ) : null}

      {errorMessage ? <Alert variant="warning">{errorMessage}</Alert> : null}

      {questions.length > 0 ? (
        <div className="mb-4">
          <Badge bg="secondary" className="me-2">Answered: {answeredCount}/{questions.length}</Badge>
          <Badge bg="dark">Score: {correctCount}/{questions.length}</Badge>
        </div>
      ) : null}

      <div className="question-list">
        {questions.map((question, index) => {
          const selected = selectedAnswers[question.id]
          const wasCorrect = selected === question.correctAnswer

          return (
            <Card className="mb-3" key={question.id}>
              <Card.Body>
                <h5 className="mb-3">
                  {index + 1}. {question.question}
                </h5>
                {question.answers.map((answer) => {
                  const isSelected = selected === answer
                  const showAnswerResult = Boolean(selected)
                  let variant = 'outline-secondary'

                  if (showAnswerResult && answer === question.correctAnswer) {
                    variant = 'success'
                  } else if (showAnswerResult && isSelected && answer !== question.correctAnswer) {
                    variant = 'danger'
                  }

                  return (
                    <Button
                      key={answer}
                      variant={variant}
                      className="d-block w-100 mb-2 text-start answer-button"
                      disabled={Boolean(selected)}
                      onClick={() => handleAnswerSelect(question.id, answer)}
                    >
                      {answer}
                    </Button>
                  )
                })}
                {selected ? (
                  <p className={`mb-0 mt-2 fw-semibold ${wasCorrect ? 'text-success' : 'text-danger'}`}>
                    {wasCorrect ? 'Correct!' : `Wrong. Correct answer: ${question.correctAnswer}`}
                  </p>
                ) : null}
              </Card.Body>
            </Card>
          )
        })}
      </div>
    </Container>
  )
}

export default App
