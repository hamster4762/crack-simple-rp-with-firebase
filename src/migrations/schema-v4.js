// 데이터구조 v4 변환. 호출 측에서 전체 결과를 원자적으로 저장한다.
// 서사요약은 빈 값으로 추가하고, 현재상태 구분선 머리말은 마크다운 머리말로 바꾼다.
export function v3tov4(source, backend) {
  if (source?.schemaVersion !== 3 || source.rooms && (typeof source.rooms !== 'object' || Array.isArray(source.rooms))) {
    throw new Error('데이터구조 3의 원본을 확인할 수 없습니다.');
  }
  const firebase = backend === 'firebase';
  const rooms = Object.create(null);
  for (const [key, stored] of Object.entries(source.rooms || {})) {
    const room = firebase ? { meta: stored.meta, ...JSON.parse(stored.data) } : stored;
    const { relevance, ...selection } = room.selection;
    rooms[key] = {
      ...room,
      memory: {
        ...room.memory,
        summary: { body: '' },
        currentState: {
          body: room.memory.currentState.body.replace(/(^|\n)[━─═]{6,}[ \t]*\r?\n[ \t]*\d+\.[ \t]*([^\n]+?)[ \t]*\r?\n[ \t]*[━─═]{6,}[^\n]*/g, '$1### $2')
        }
      },
      selection: { summaryEnabled: true, ...selection }
    };
  }
  const settings = firebase && source.settings
    ? { ...JSON.parse(source.settings.data), updatedAt: source.settings.updatedAt }
    : source.settings || { customGuides: {}, guideModes: {}, autoBuildPeriod: 10, updatedAt: 0 };
  const record = wire => ({ items: JSON.parse(wire.data), updatedAt: wire.updatedAt });
  const presets = firebase
    ? {
      library: source.presets?.library ? record(source.presets.library) : { items: [], updatedAt: 0 },
      links: Object.fromEntries(Object.entries(source.presets?.links || {}).map(([key, wire]) => [key, record(wire)]))
    }
    : source.presets || { library: { items: [], updatedAt: 0 }, links: {} };
  return { schemaVersion: 4, rooms, settings, presets };
}
