import { render } from 'preact'
import '@fontsource/caveat/latin-500.css'
import '@fontsource/caveat/latin-700.css'
import '@fontsource/space-mono/latin-400.css'
import '@fontsource/space-mono/latin-700.css'
import './styles.css'
import { App } from './app'

render(<App />, document.getElementById('app')!)
