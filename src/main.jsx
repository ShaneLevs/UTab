import React from 'react'
import ReactDOM from 'react-dom/client'
import './main.css'
import App from './App.jsx'

class ErrorBoundary extends React.Component {
  constructor (props) {
    super(props)
    this.state = { hasError: false }
  }

  static getDerivedStateFromError () {
    return { hasError: true }
  }

  componentDidCatch (error, info) {
    console.error('[UTab] ErrorBoundary caught:', error, info)
  }

  render () {
    if (this.state.hasError) {
      return (
        <div style={{
          display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
          minHeight: '100vh', color: '#fff', fontFamily: 'sans-serif', textAlign: 'center', padding: 40,
        }}>
          <h2 style={{ marginBottom: 12 }}>出现了一些问题</h2>
          <p style={{ opacity: 0.6, marginBottom: 20 }}>页面渲染时发生错误，请尝试刷新</p>
          <button
            onClick={() => window.location.reload()}
            style={{
              padding: '8px 24px', borderRadius: 8, border: 'none',
              background: 'rgba(255,255,255,0.15)', color: '#fff', cursor: 'pointer', fontSize: 14,
            }}
          >
            刷新页面
          </button>
        </div>
      )
    }
    return this.props.children
  }
}

ReactDOM.createRoot(document.getElementById('root')).render(
  <ErrorBoundary>
    <App />
  </ErrorBoundary>
)
