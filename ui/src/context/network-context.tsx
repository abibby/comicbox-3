import { ComponentChildren, createContext, h } from 'preact'
import { useContext, useEffect, useState } from 'preact/hooks'
import { healthAPI } from 'src/api'

export type NetworkState = {
    server: boolean
    network: boolean
    pingMs: number
}

const networkStateContext = createContext<NetworkState>({
    server: true,
    network: true,
    pingMs: 0,
})

export function NetworkProvider({ children }: { children: ComponentChildren }) {
    const P = networkStateContext.Provider

    const [state, setState] = useState<NetworkState>({
        server: true,
        network: navigator.onLine,
        pingMs: 0,
    })

    useEffect(() => {
        const checkServer = () => {
            const t0 = Date.now()
            void healthAPI
                .health()
                .then(() => true)
                .catch(() => false)
                .then(serverState =>
                    setState(s => ({
                        ...s,
                        server: serverState,
                        pingMs: Date.now() - t0,
                    })),
                )
        }
        checkServer()
        const id = setInterval(checkServer, 5000)

        const setOnlineTrue = () => setState(s => ({ ...s, network: true }))
        const setOnlineFalse = () => setState(s => ({ ...s, network: false }))

        window.addEventListener('online', setOnlineTrue)
        window.addEventListener('offline', setOnlineFalse)
        return () => {
            clearInterval(id)
            window.removeEventListener('online', setOnlineTrue)
            window.removeEventListener('offline', setOnlineFalse)
        }
    }, [])

    return <P value={state}>{children}</P>
}

export function useNetworkState(): NetworkState {
    return useContext(networkStateContext)
}
