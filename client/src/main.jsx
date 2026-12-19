import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import "./app.css"
import { BrowserRouter } from 'react-router'
import { HelmetProvider } from 'react-helmet-async'
import App from './App.jsx'
import { Provider } from "react-redux"
import { store } from "./store/index.js"
import axios from "axios"
import { QueryClient, QueryClientProvider } from "@tanstack/react-query"

axios.defaults.withCredentials = true

const queryClient = new QueryClient()

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <Provider store={store}>
      <HelmetProvider>
        <BrowserRouter>
          <QueryClientProvider client={queryClient}>
            <App />
          </QueryClientProvider>
        </BrowserRouter>
      </HelmetProvider>
    </Provider>
  </StrictMode>
)
