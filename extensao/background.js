// Abre o post em uma nova aba (em segundo plano, ao lado da aba atual).
chrome.runtime.onMessage.addListener((msg, sender) => {
  if (!msg || msg.type !== "open-post" || typeof msg.url !== "string") return;
  if (!/^https:\/\/www\.instagram\.com\/(p|reel|tv)\/[\w-]+\/?/.test(msg.url)) return;
  const tab = sender.tab;
  chrome.tabs.create({
    url: msg.url,
    active: !!msg.active,
    index: tab ? tab.index + 1 : undefined,
    openerTabId: tab ? tab.id : undefined
  });
});
