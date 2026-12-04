import { Component, ReactNode } from 'react'
export default class ErrorBoundary extends Component<{ children: ReactNode }, { bad: boolean }> {
  state = { bad: false }
  static getDerivedStateFromError() { return { bad: true } }
  render() {
    return this.state.bad ? <div className="mx-auto max-w-xl px-4 py-24 text-center"><h1 className="text-4xl font-extrabold">Something went wrong</h1>
      <p className="mt-4 text-mist">Please reload the page. If it keeps happening, let us know.</p><a href="/" className="inline-block mt-8 bg-teal px-6 py-3 font-semibold hover:bg-foam hover:text-tide">Back to homepage</a></div> : this.props.children
  }
}
