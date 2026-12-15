document.querySelector('form').onsubmit = async (e) => {
  e.preventDefault()
  const key = document.querySelector('input').value.trim()
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true })
  const message = await chrome.runtime.sendMessage({ key, tabId: tab.id })
  document.querySelector('[role=status]').textContent = message
}
