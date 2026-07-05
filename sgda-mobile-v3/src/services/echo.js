import Pusher from "pusher-js/react-native"
import Echo from "laravel-echo"

let echo = null

export const getEcho = () => {
  if (!echo) {
    const pusher = new Pusher("hgk4yoxcs5dc64t7gijl", {
      wsHost: "192.168.1.42",
      wsPort: 8080,
      forceTLS: false,
      enabledTransports: ["ws"],
      cluster: "mt1",
    })

    echo = new Echo({
      broadcaster: "reverb",
      key: "hgk4yoxcs5dc64t7gijl",
      wsHost: "192.168.1.42",
      wsPort: 8080,
      wssPort: 8080,
      forceTLS: false,
      enabledTransports: ["ws"],
      client: pusher,
    })
  }
  return echo
}

export default getEcho