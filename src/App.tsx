import { useEffect } from 'react'
import { BrowserRouter } from 'react-router-dom'
import { InstallGate } from './components/pwa/InstallGate'
import AppRouter from './router/AppRouter'
import { useVigiaStore } from './store/useVigiaStore'

function App() {
  const cargarConfig = useVigiaStore((state) => state.cargarConfig)

  // Configuración pública del servidor (modo demo, clave de push): se pide
  // una vez al arrancar, antes incluso del login.
  useEffect(() => {
    void cargarConfig()
  }, [cargarConfig])

  return (
    <InstallGate>
      <BrowserRouter>
        <AppRouter />
      </BrowserRouter>
    </InstallGate>
  )
}

export default App
