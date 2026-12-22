export const SEARCH_INPUT_ID = 'pattern-search';

/**
 * 찾기 화면을 연 직후 입력칸에 커서를 둔다. 아이폰은 누른 동작 안에서 바로
 * focus()를 불러야 키보드가 올라오므로, 화면을 즉시 그린 뒤 같은 동작 안에서 부른다.
 */
export function focusSearchInput(): void {
  document.getElementById(SEARCH_INPUT_ID)?.focus();
}
