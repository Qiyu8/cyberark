// Original stamps and favorites remain in v1. The route imports only discovery evidence.
export async function routeStore(route, oldKeys) {
  let db,
    state = route.initial(oldKeys)
  function transact(event) {
    return new Promise((resolve, reject) => {
      const tx = db.transaction('routes', 'readwrite')
      const store = tx.objectStore('routes')
      const request = store.get(route.id)
      let next
      request.onsuccess = () => {
        const current = request.result === undefined ? state : request.result
        if (!route.valid(current)) {
          tx.abort()
          return
        }
        next = event ? route.change(current, event) : current
        if (!request.result || next !== current) store.put(next, route.id)
      }
      tx.oncomplete = () => resolve(next)
      tx.onabort = () => reject(tx.error || Error('无法写入路线存档'))
    })
  }
  try {
    db = await new Promise((resolve, reject) => {
      const request = indexedDB.open('cyberark.world.v2', 1)
      request.onupgradeneeded = () => request.result.createObjectStore('routes')
      request.onsuccess = () => resolve(request.result)
      request.onerror = () => reject(request.error)
      request.onblocked = () => reject(Error('存档暂不可用'))
    })
    state = await transact()
  } catch {
    db?.close()
    db = null
  }
  let pending = Promise.resolve()
  return {
    get state() {
      return state
    },
    get persistent() {
      return !!db
    },
    commit(event) {
      pending = pending
        .catch(() => {})
        .then(async () => {
          const fallback = route.change(state, event)
          if (db) {
            try {
              state = await transact(event)
              return
            } catch {
              db.close()
              db = null
            }
          }
          state = fallback
        })
      return pending
    },
  }
}
