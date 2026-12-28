/*
  Open Rowing Monitor, https://github.com/JaapvanEkris/openrowingmonitor

  Initialization file of the Open Rowing Monitor App
*/
/* eslint-disable no-console -- This runs client side, so I guess we have no logging capabilities? */
import NoSleep from '@zakj/no-sleep'
import { APP_STATE } from '../store/appState'
import { trackSplits } from './split-utils'
import type { AppState } from '../store/types'

interface AppInterface {
  updateState: (newState: Partial<AppState>) => void
  getState: () => AppState
}

export function createApp (app: AppInterface) {
  let socket: WebSocket | undefined

  initWebsocket()
  resetFields()
  requestWakeLock()

  let initialWebsocketOpenend = true
  function initWebsocket () {
    // use the native websocket implementation of browser to communicate with backend
    socket = new WebSocket(`ws://${import.meta.env.DEV ? `${location.hostname}:${80}` : location.host}/websocket`)

    socket.addEventListener('open', () => {
      console.log('websocket opened')
      if (initialWebsocketOpenend) {
        initialWebsocketOpenend = false
      }
    })

    socket.addEventListener('error', (error) => {
      console.log('websocket error', error)
      socket?.close()
    })

    socket.addEventListener('close', () => {
      console.log('websocket closed, attempting reconnect')
      setTimeout(() => {
        initWebsocket()
      }, 1000)
    })

    // todo: we should use different types of messages to make processing easier
    socket.addEventListener('message', (event) => {
      try {
        const message = JSON.parse(event.data)
        if (!message.type) {
          console.error('message does not contain messageType specifier', message)
          return
        }
        const data = message.data
        switch (message.type) {
          case 'config': {
            app.updateState({ ...app.getState(), config: { ...app.getState().config, ...data } })
            break
          }
          case 'metrics': {
            // done here and not in a component, as components can skip messages
            const appState = app.getState()
            app.updateState({ ...appState, metrics: data, splitHistory: trackSplits(appState.splitHistory, data) })
            break
          }
          default: {
            console.error('unknown message type: %s', message.type, message.data)
          }
        }
      } catch (err) {
        console.log(err)
      }
    })
  }

  async function requestWakeLock () {
    // Chrome enables the new Wake Lock API only if the connection is secured via SSL
    // This is quite annoying for IoT use cases like this one, where the device sits on the
    // local network and is directly addressed by its IP.
    // In this case the only way of using SSL is by creating a self signed certificate, and
    // that would pop up different warnings in the browser (and also prevents fullscreen via
    // a home screen icon so it can show these warnings). Okay, enough ranting :-)
    // In this case we use the good old hacky way of keeping the screen on via a hidden video.
    const noSleep = new NoSleep()
    document.addEventListener('click', function enableNoSleep () {
      document.removeEventListener('click', enableNoSleep, false)
      noSleep.enable()
    }, false)
  }

  function resetFields () {
    const appState = app.getState()
    // drop all metrics except heartrate
    const { heartrate, heartRateBatteryLevel } = appState.metrics
    app.updateState({ metrics: { ...APP_STATE.metrics, heartrate, heartRateBatteryLevel } })
  }

  function handleAction (action: { command: string }) {
    if (!socket) {
      console.error('no socket available for communication!')
      return
    }
    switch (action.command) {
      case 'switchBlePeripheralMode': {
        socket.send(JSON.stringify({ command: 'switchBlePeripheralMode' }))
        break
      }
      case 'switchAntPeripheralMode': {
        socket.send(JSON.stringify({ command: 'switchAntPeripheralMode' }))
        break
      }
      case 'switchHrmMode': {
        socket.send(JSON.stringify({ command: 'switchHrmMode' }))
        break
      }
      case 'reset': {
        resetFields()
        socket.send(JSON.stringify({ command: 'reset' }))
        break
      }
      case 'updateIntervalSettings': {
        socket.send(JSON.stringify({ command: 'updateIntervalSettings', data: action.data }))
        break
      }
      case 'upload': {
        socket.send(JSON.stringify({ command: 'upload' }))
        break
      }
      case 'shutdown': {
        socket.send(JSON.stringify({ command: 'shutdown' }))
        break
      }
      default: {
        console.error('no handler defined for action', action)
      }
    }
  }

  return {
    handleAction
  }
}
