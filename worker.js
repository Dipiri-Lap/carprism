// 홈 주소(/)를 index.html로 연결한다. html_handling "none"이라 /가 자동으로 index.html을 찾지 않기 때문.
// 그 외 요청은 정적 자산에 그대로 넘기며, 없는 주소는 not_found_handling(404-page)이 처리한다.
export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === '/') {
      url.pathname = '/index.html';
      return env.ASSETS.fetch(new Request(url, request));
    }
    return env.ASSETS.fetch(request);
  },
};
