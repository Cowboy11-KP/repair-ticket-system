import { setTimeout as delay } from 'node:timers/promises'

async function showUrl() {
  for (let attempt = 0; attempt < 30; attempt++) {
    try {
      const response = await fetch('http://quick-tunnel:2000/quicktunnel', {
        signal: AbortSignal.timeout(1500),
      })
      const { hostname } = await response.json()
      if (response.ok && /^[a-z0-9-]+\.trycloudflare\.com$/.test(hostname)) {
        const url = 'https://' + hostname + '/track'
        console.log('[RepairDesk] QR khách hàng  ' + url)
        for (let check = 0; check < 3; check++) {
          const page = await fetch(url, {
            method: 'HEAD', redirect: 'error', signal: AbortSignal.timeout(3000),
          }).catch(() => null)
          if (page?.ok && page.headers.get('x-repairdesk-track') === '1') {
            console.log('[RepairDesk] Đã truy cập được trang tra cứu qua HTTPS.')
            return
          }
          if (check < 2) await delay(3000)
        }
        console.warn('[RepairDesk] Chưa truy cập được URL tạm. Kiểm tra DNS và thử quét trước khi in.')
        return
      }
    } catch {
      // cloudflared may still be requesting a hostname.
    }
    await delay(1000)
  }
  console.warn('[RepairDesk] Chưa lấy được tên miền. Xem docker compose logs quick-tunnel')
}

await showUrl()
