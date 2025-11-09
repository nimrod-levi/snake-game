import { useState, useEffect, useCallback, useRef } from 'react'
import './SnakeGame.css'

interface Position {
  x: number
  y: number
}

type Direction = 'UP' | 'DOWN' | 'LEFT' | 'RIGHT'

const GRID_SIZE = 20
const INITIAL_SNAKE: Position[] = [
  { x: 10, y: 10 },
  { x: 10, y: 11 },
  { x: 10, y: 12 },
]

const INITIAL_DIRECTION: Direction = 'UP'
const INITIAL_GAME_SPEED = 150
const MIN_SPEED = 50
const MAX_SPEED = 500
const SPEED_STEP = 25

interface ThemeColors {
  snakeHead: string
  snakeBody: string
  food: string
  bgStart: string
  bgEnd: string
}

const DEFAULT_THEME: ThemeColors = {
  snakeHead: '#84fab0',
  snakeBody: '#a8edea',
  food: '#ff6b6b',
  bgStart: '#667eea',
  bgEnd: '#764ba2',
}

const SnakeGame = () => {
  const [snake, setSnake] = useState<Position[]>(INITIAL_SNAKE)
  const [food, setFood] = useState<Position>({ x: 15, y: 15 })
  const [gameOver, setGameOver] = useState(false)
  const [score, setScore] = useState(0)
  const [isPaused, setIsPaused] = useState(true)
  const [gameStarted, setGameStarted] = useState(false)
  const [theme, setTheme] = useState<ThemeColors>(DEFAULT_THEME)
  const [showThemePicker, setShowThemePicker] = useState(false)
  const [gameSpeed, setGameSpeed] = useState(INITIAL_GAME_SPEED)
  const [windowSize, setWindowSize] = useState({
    width: window.innerWidth,
    height: window.innerHeight,
  })
  
  const directionRef = useRef<Direction>(INITIAL_DIRECTION)
  const gameLoopRef = useRef<number | null>(null)

  // Generate random food position
  const generateFood = useCallback((currentSnake: Position[]): Position => {
    const maxX = GRID_SIZE - 1
    const maxY = GRID_SIZE - 1
    let newFood: Position
    
    do {
      newFood = {
        x: Math.floor(Math.random() * maxX),
        y: Math.floor(Math.random() * maxY),
      }
    } while (
      currentSnake.some((segment: Position) => segment.x === newFood.x && segment.y === newFood.y)
    )
    
    return newFood
  }, [])

  // Check collision (only self collision, no wall collision for wraparound)
  const checkCollision = useCallback((head: Position, body: Position[]): boolean => {
    // Self collision only
    return body.some(
      segment => segment.x === head.x && segment.y === head.y
    )
  }, [])

  // Move snake
  const moveSnake = useCallback(() => {
    if (gameOver || isPaused || !gameStarted) return

    setSnake((prevSnake: Position[]) => {
      const currentDirection = directionRef.current
      const head = { ...prevSnake[0] }

      switch (currentDirection) {
        case 'UP':
          head.y -= 1
          break
        case 'DOWN':
          head.y += 1
          break
        case 'LEFT':
          head.x -= 1
          break
        case 'RIGHT':
          head.x += 1
          break
      }

      // Wrap around the grid edges
      if (head.x < 0) {
        head.x = GRID_SIZE - 1
      } else if (head.x >= GRID_SIZE) {
        head.x = 0
      }
      if (head.y < 0) {
        head.y = GRID_SIZE - 1
      } else if (head.y >= GRID_SIZE) {
        head.y = 0
      }

      // Check collision (only self collision now)
      if (checkCollision(head, prevSnake)) {
        setGameOver(true)
        return prevSnake
      }

      const newSnake = [head, ...prevSnake]

      // Check if food eaten
      if (head.x === food.x && head.y === food.y) {
        setScore((prev: number) => prev + 10)
        setFood(generateFood(newSnake))
        return newSnake
      }

      // Remove tail
      newSnake.pop()
      return newSnake
    })
  }, [food, gameOver, isPaused, gameStarted, checkCollision, generateFood])

  // Keyboard controls
  useEffect(() => {
    const handleKeyPress = (e: KeyboardEvent) => {
      if (!gameStarted && e.key !== ' ') return
      
      if (e.key === ' ' || e.key === 'Enter') {
        if (gameOver) {
          resetGame()
        } else {
          setGameStarted(true)
          setIsPaused(prev => !prev)
        }
        return
      }

      if (isPaused) return

      const keyMap: Record<string, Direction> = {
        ArrowUp: 'UP',
        ArrowDown: 'DOWN',
        ArrowLeft: 'LEFT',
        ArrowRight: 'RIGHT',
        w: 'UP',
        W: 'UP',
        s: 'DOWN',
        S: 'DOWN',
        a: 'LEFT',
        A: 'LEFT',
        d: 'RIGHT',
        D: 'RIGHT',
      }

      const newDirection: Direction | undefined = keyMap[e.key]
      if (newDirection) {
        const oppositeDirections: Record<Direction, Direction> = {
          UP: 'DOWN',
          DOWN: 'UP',
          LEFT: 'RIGHT',
          RIGHT: 'LEFT',
        }

        // Prevent going in opposite direction
        if (newDirection !== oppositeDirections[directionRef.current]) {
          directionRef.current = newDirection
        }
      }
    }

    window.addEventListener('keydown', handleKeyPress)
    return () => window.removeEventListener('keydown', handleKeyPress)
  }, [gameStarted, gameOver, isPaused])

  // Game loop
  useEffect(() => {
    if (gameStarted && !gameOver && !isPaused) {
      // Clear existing interval if any
      if (gameLoopRef.current) {
        clearInterval(gameLoopRef.current)
      }
      gameLoopRef.current = window.setInterval(moveSnake, gameSpeed)
    } else {
      if (gameLoopRef.current) {
        clearInterval(gameLoopRef.current)
        gameLoopRef.current = null
      }
    }

    return () => {
      if (gameLoopRef.current) {
        clearInterval(gameLoopRef.current)
      }
    }
  }, [gameStarted, gameOver, isPaused, moveSnake, gameSpeed])

  // Touch controls for mobile
  const handleSwipe = useCallback((startX: number, startY: number, endX: number, endY: number) => {
    if (!gameStarted || isPaused) {
      if (!gameStarted) {
        setGameStarted(true)
      }
      return
    }

    const deltaX = endX - startX
    const deltaY = endY - startY
    const absDeltaX = Math.abs(deltaX)
    const absDeltaY = Math.abs(deltaY)

    // Minimum swipe distance
    if (absDeltaX < 30 && absDeltaY < 30) return

    const oppositeDirections: Record<Direction, Direction> = {
      UP: 'DOWN',
      DOWN: 'UP',
      LEFT: 'RIGHT',
      RIGHT: 'LEFT',
    }

      if (absDeltaX > absDeltaY) {
      // Horizontal swipe
      const newDirection = deltaX > 0 ? 'RIGHT' : 'LEFT'
      if (newDirection !== oppositeDirections[directionRef.current]) {
        directionRef.current = newDirection
      }
    } else {
      // Vertical swipe
      const newDirection = deltaY > 0 ? 'DOWN' : 'UP'
      if (newDirection !== oppositeDirections[directionRef.current]) {
        directionRef.current = newDirection
      }
    }
  }, [gameStarted, isPaused])

  // Touch event handlers
  const touchStartRef = useRef<{ x: number; y: number } | null>(null)

  const handleTouchStart = (e: React.TouchEvent) => {
    const touch = e.touches[0]
    touchStartRef.current = { x: touch.clientX, y: touch.clientY }
  }

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (!touchStartRef.current) return
    
    const touch = e.changedTouches[0]
    const endX = touch.clientX
    const endY = touch.clientY
    
    handleSwipe(
      touchStartRef.current.x,
      touchStartRef.current.y,
      endX,
      endY
    )
    
    touchStartRef.current = null
  }

  // Reset game
  const resetGame = () => {
    setSnake(INITIAL_SNAKE)
    directionRef.current = INITIAL_DIRECTION
    setFood(generateFood(INITIAL_SNAKE))
    setGameOver(false)
    setScore(0)
    setIsPaused(false)
    setGameStarted(true)
  }

  // Speed controls
  const increaseSpeed = () => {
    setGameSpeed((prev) => Math.max(MIN_SPEED, prev - SPEED_STEP))
  }

  const decreaseSpeed = () => {
    setGameSpeed((prev) => Math.min(MAX_SPEED, prev + SPEED_STEP))
  }

  // Handle window resize
  useEffect(() => {
    const handleResize = () => {
      setWindowSize({
        width: window.innerWidth,
        height: window.innerHeight,
      })
    }

    window.addEventListener('resize', handleResize)
    return () => window.removeEventListener('resize', handleResize)
  }, [])

  // Initialize food position
  useEffect(() => {
    setFood(generateFood(INITIAL_SNAKE))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Apply theme colors to CSS variables
  useEffect(() => {
    const root = document.documentElement
    root.style.setProperty('--snake-head-color', theme.snakeHead)
    root.style.setProperty('--snake-body-color', theme.snakeBody)
    root.style.setProperty('--food-color', theme.food)
    root.style.setProperty('--bg-start-color', theme.bgStart)
    root.style.setProperty('--bg-end-color', theme.bgEnd)
  }, [theme])

  // Theme handlers
  const handleThemeChange = (colorType: keyof ThemeColors, color: string) => {
    setTheme((prev) => ({
      ...prev,
      [colorType]: color,
    }))
  }

  const resetTheme = () => {
    setTheme(DEFAULT_THEME)
  }

  // Direction button handlers
  const handleDirectionClick = (newDirection: Direction) => {
    if (!gameStarted) {
      setGameStarted(true)
      return
    }
    
    if (isPaused) return

    const oppositeDirections: Record<Direction, Direction> = {
      UP: 'DOWN',
      DOWN: 'UP',
      LEFT: 'RIGHT',
      RIGHT: 'LEFT',
    }

    if (newDirection !== oppositeDirections[directionRef.current]) {
      directionRef.current = newDirection
    }
  }

  return (
    <div className="snake-game-container" data-window-width={windowSize.width} data-window-height={windowSize.height}>
      <div className="game-header">
        <div className="score">Score: {score}</div>
        <div className="header-center">
          <div className="speed-section">
            <span className="speed-title">Speed:</span>
            <div className="speed-controls">
              <button
                className="speed-button"
                onClick={decreaseSpeed}
                aria-label="Decrease Speed"
                title="Decrease Speed (Slower)"
                disabled={gameSpeed >= MAX_SPEED}
              >
                −
              </button>
              <span className="speed-display">
                {Math.round((1000 / gameSpeed) * 10) / 10}x
              </span>
              <button
                className="speed-button"
                onClick={increaseSpeed}
                aria-label="Increase Speed"
                title="Increase Speed (Faster)"
                disabled={gameSpeed <= MIN_SPEED}
              >
                +
              </button>
            </div>
          </div>
        </div>
        <div className="header-right">
          <div className="game-status">
            {!gameStarted && 'Press Space to Start'}
            {gameStarted && isPaused && !gameOver && 'Paused'}
            {gameOver && 'Game Over!'}
          </div>
          <button
            className="theme-toggle-button"
            onClick={() => setShowThemePicker(!showThemePicker)}
            aria-label="Toggle Theme Picker"
            title="Customize Theme"
          >
            🎨
          </button>
        </div>
      </div>

      {showThemePicker && (
        <div className="theme-picker">
          <div className="theme-picker-header">
            <h3>Customize Theme</h3>
            <button
              className="close-theme-button"
              onClick={() => setShowThemePicker(false)}
              aria-label="Close Theme Picker"
            >
              ×
            </button>
          </div>
          <div className="theme-controls">
            <div className="theme-control-group">
              <label htmlFor="snake-head-color">Snake Head:</label>
              <div className="color-input-wrapper">
                <input
                  type="color"
                  id="snake-head-color"
                  value={theme.snakeHead}
                  onChange={(e) => handleThemeChange('snakeHead', e.target.value)}
                  className="color-input"
                />
                <input
                  type="text"
                  value={theme.snakeHead}
                  onChange={(e) => handleThemeChange('snakeHead', e.target.value)}
                  className="color-text-input"
                  placeholder="#84fab0"
                />
              </div>
            </div>
            <div className="theme-control-group">
              <label htmlFor="snake-body-color">Snake Body:</label>
              <div className="color-input-wrapper">
                <input
                  type="color"
                  id="snake-body-color"
                  value={theme.snakeBody}
                  onChange={(e) => handleThemeChange('snakeBody', e.target.value)}
                  className="color-input"
                />
                <input
                  type="text"
                  value={theme.snakeBody}
                  onChange={(e) => handleThemeChange('snakeBody', e.target.value)}
                  className="color-text-input"
                  placeholder="#a8edea"
                />
              </div>
            </div>
            <div className="theme-control-group">
              <label htmlFor="food-color">Food:</label>
              <div className="color-input-wrapper">
                <input
                  type="color"
                  id="food-color"
                  value={theme.food}
                  onChange={(e) => handleThemeChange('food', e.target.value)}
                  className="color-input"
                />
                <input
                  type="text"
                  value={theme.food}
                  onChange={(e) => handleThemeChange('food', e.target.value)}
                  className="color-text-input"
                  placeholder="#ff6b6b"
                />
              </div>
            </div>
            <div className="theme-divider"></div>
            <div className="theme-section-title">App Background</div>
            <div className="theme-control-group">
              <label htmlFor="bg-start-color">Background Start:</label>
              <div className="color-input-wrapper">
                <input
                  type="color"
                  id="bg-start-color"
                  value={theme.bgStart}
                  onChange={(e) => handleThemeChange('bgStart', e.target.value)}
                  className="color-input"
                />
                <input
                  type="text"
                  value={theme.bgStart}
                  onChange={(e) => handleThemeChange('bgStart', e.target.value)}
                  className="color-text-input"
                  placeholder="#667eea"
                />
              </div>
            </div>
            <div className="theme-control-group">
              <label htmlFor="bg-end-color">Background End:</label>
              <div className="color-input-wrapper">
                <input
                  type="color"
                  id="bg-end-color"
                  value={theme.bgEnd}
                  onChange={(e) => handleThemeChange('bgEnd', e.target.value)}
                  className="color-input"
                />
                <input
                  type="text"
                  value={theme.bgEnd}
                  onChange={(e) => handleThemeChange('bgEnd', e.target.value)}
                  className="color-text-input"
                  placeholder="#764ba2"
                />
              </div>
            </div>
          </div>
          <div className="theme-picker-footer">
            <button className="reset-theme-button" onClick={resetTheme}>
              Reset to Default
            </button>
          </div>
        </div>
      )}

      <div
        className="game-board"
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
      >
        {Array.from({ length: GRID_SIZE * GRID_SIZE }).map((_, index) => {
          const x = index % GRID_SIZE
          const y = Math.floor(index / GRID_SIZE)
          const isSnakeHead = snake[0]?.x === x && snake[0]?.y === y
      const isSnakeBody = snake.slice(1).some(
        (segment: Position) => segment.x === x && segment.y === y
      )
          const isFood = food.x === x && food.y === y

          return (
            <div
              key={index}
              className={`cell ${isSnakeHead ? 'snake-head' : ''} ${
                isSnakeBody ? 'snake-body' : ''
              } ${isFood ? 'food' : ''}`}
            />
          )
        })}

        {gameOver && (
          <div className="game-over-overlay">
            <div className="game-over-content">
              <h2>Game Over!</h2>
              <p>Final Score: {score}</p>
              <button onClick={resetGame} className="restart-button">
                Play Again
              </button>
            </div>
          </div>
        )}
      </div>

      <div className="controls">
        <div className="mobile-controls">
          <button
            className="direction-button up"
            onClick={() => handleDirectionClick('UP')}
            aria-label="Move Up"
          >
            ↑
          </button>
          <div className="horizontal-controls">
            <button
              className="direction-button left"
              onClick={() => handleDirectionClick('LEFT')}
              aria-label="Move Left"
            >
              ←
            </button>
            <button
              className="direction-button down"
              onClick={() => handleDirectionClick('DOWN')}
              aria-label="Move Down"
            >
              ↓
            </button>
            <button
              className="direction-button right"
              onClick={() => handleDirectionClick('RIGHT')}
              aria-label="Move Right"
            >
              →
            </button>
          </div>
        </div>
        <div className="action-buttons">
          <button
            className="action-button"
            onClick={() => {
              if (gameOver) {
                resetGame()
              } else {
                setIsPaused((prev: boolean) => !prev)
                if (!gameStarted) {
                  setGameStarted(true)
                }
              }
            }}
          >
            {gameOver ? 'Restart' : isPaused ? 'Resume' : 'Pause'}
          </button>
        </div>
      </div>

      <div className="instructions">
        <p>Use arrow keys or swipe to control</p>
        <p>Press Space to pause/resume</p>
      </div>
    </div>
  )
}

export default SnakeGame

