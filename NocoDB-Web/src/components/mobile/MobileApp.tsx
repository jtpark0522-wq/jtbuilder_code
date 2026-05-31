import { useEffect, useState } from 'react';
import { Home, Table2, Search, Settings, ChevronDown, Grid3x3, Kanban, Image, SlidersHorizontal, X } from 'lucide-react';
import { useAppStore } from '../../store/useAppStore';
import { seedDemoData } from '../../store/db';
import type { Base, Table, View, AppRecord } from '../../types';
import { MobileGrid } from './MobileGrid';
import { MobileRecord } from './MobileRecord';
import { BottomSheet, BSItem } from './BottomSheet';
import { KanbanView } from '../kanban/KanbanView';
import { GalleryView } from '../gallery/GalleryView';

type Tab = 'home' | 'tables' | 'search' | 'settings';
type Screen = 'home' | 'table' | 'record';

const VIEW_ICONS: Record<string, React.ReactNode> = {
  grid:    <Grid3x3    size={15} />,
  kanban:  <Kanban     size={15} />,
  gallery: <Image      size={15} />,
};
const VIEW_LABELS: Record<string, string> = {
  grid:'그리드', kanban:'칸반', gallery:'갤러리',
};

export function MobileApp() {
  const {
    bases, tables, fields, views, records,
    loadBases, loadTables, loadTableData,
    createView, setActiveView, activeViewId,
    createRecord, updateRecord, deleteRecord,
  } = useAppStore();

  const [tab, setTab] = useState<Tab>('home');
  const [screen, setScreen] = useState<Screen>('home');
  const [activeBase, setActiveBase] = useState<Base | null>(null);
  const [activeTable, setActiveTable] = useState<Table | null>(null);
  const [editingRecord, setEditingRecord] = useState<AppRecord | null>(null);
  const [isNewRecord, setIsNewRecord] = useState(false);

  const [showTableSheet, setShowTableSheet] = useState(false);
  const [showViewSheet, setShowViewSheet] = useState(false);
  const [showSearch, setShowSearch] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => { seedDemoData(); loadBases(); }, []);
  useEffect(() => { if (activeBase) loadTables(activeBase.id); }, [activeBase?.id]);
  useEffect(() => {
    if (activeTable) {
      loadTableData(activeTable.id);
    }
  }, [activeTable?.id]);

  // 첫 베이스/테이블 자동 선택
  useEffect(() => {
    if (bases.length > 0 && !activeBase) {
      const b = bases[0];
      setActiveBase(b);
    }
  }, [bases]);

  useEffect(() => {
    if (activeBase && tables.length > 0 && !activeTable) {
      const t = tables.filter(x => x.baseId === activeBase.id)[0];
      if (t) {
        setActiveTable(t);
        setScreen('table');
      }
    }
  }, [tables, activeBase]);

  const tableFields  = activeTable ? (fields[activeTable.id]  ?? []) : [];
  const tableViews   = activeTable ? (views[activeTable.id]   ?? []) : [];
  const tableRecords = activeTable ? (records[activeTable.id] ?? []) : [];
  const activeView   = tableViews.find(v => v.id === activeViewId) ?? tableViews[0];

  const filteredRecords = searchQuery
    ? tableRecords.filter(r => tableFields.some(f => String(r.data[f.id] ?? '').toLowerCase().includes(searchQuery.toLowerCase())))
    : tableRecords;

  const selectTable = (t: Table) => {
    setActiveTable(t);
    setScreen('table');
    setShowTableSheet(false);
  };

  const openRecord = (record: AppRecord) => {
    setEditingRecord(record);
    setIsNewRecord(false);
    setScreen('record');
  };

  const openNewRecord = (_groupVal?: string) => {
    setEditingRecord(null);
    setIsNewRecord(true);
    setScreen('record');
  };

  const handleSaveRecord = (data: Record<string, unknown>) => {
    if (!activeTable) return;
    if (editingRecord) {
      updateRecord(editingRecord.id, activeTable.id, data);
    } else {
      createRecord(activeTable.id, data);
    }
    setScreen('table');
  };

  const addView = (type: View['type']) => {
    if (!activeTable) return;
    const names: Record<string, string> = { grid:'그리드 뷰', kanban:'칸반 뷰', gallery:'갤러리 뷰' };
    createView(activeTable.id, names[type], type);
    setShowViewSheet(false);
  };

  // ── 홈 화면 ──────────────────────────────────────────────────────────────
  const HomeScreen = () => (
    <div style={{ flex: 1, overflowY: 'auto', padding: '16px 0' }}>
      <div style={{ padding: '0 16px 12px', fontSize: 20, fontWeight: 700, color: '#111827' }}>
        베이스
      </div>
      {bases.map(b => (
        <button key={b.id}
          onClick={() => {
            setActiveBase(b);
            const ts = tables.filter(t => t.baseId === b.id);
            if (ts.length > 0) { setActiveTable(ts[0]); setScreen('table'); }
          }}
          style={{ display: 'flex', alignItems: 'center', gap: 14, width: '100%', padding: '14px 16px', background: 'none', border: 'none', borderBottom: '1px solid #F3F4F6', cursor: 'pointer', WebkitTapHighlightColor: 'transparent' } as React.CSSProperties}
        >
          <div style={{ width: 40, height: 40, borderRadius: 10, background: b.color, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
            <span style={{ color: 'white', fontSize: 20 }}>🗃️</span>
          </div>
          <div style={{ flex: 1, textAlign: 'left' }}>
            <div style={{ fontSize: 16, fontWeight: 600, color: '#111827' }}>{b.name}</div>
            <div style={{ fontSize: 12, color: '#9CA3AF', marginTop: 2 }}>
              {new Date(b.createdAt).toLocaleDateString('ko-KR')}
            </div>
          </div>
          <span style={{ color: '#D1D5DB', fontSize: 20 }}>›</span>
        </button>
      ))}
    </div>
  );

  // ── 테이블 화면 ────────────────────────────────────────────────────────────
  const TableScreen = () => (
    <>
      {/* 상단 헤더 */}
      <div style={{ background: 'white', borderBottom: '1px solid #F0F0F0', flexShrink: 0, paddingTop: 'env(safe-area-inset-top, 0px)' }}>
        {/* 1행: 베이스명 + 테이블 선택 */}
        <div style={{ height: 48, padding: '0 12px', display: 'flex', alignItems: 'center', gap: 8 }}>
          <button
            onClick={() => setScreen('home')}
            style={{ display: 'flex', alignItems: 'center', gap: 2, padding: '6px 8px', background: 'none', border: 'none', cursor: 'pointer', color: '#2D7FF9', fontSize: 15, WebkitTapHighlightColor: 'transparent', flexShrink: 0 } as React.CSSProperties}
          >
            <span style={{ fontSize: 18 }}>‹</span>
          </button>

          {/* 테이블 선택 버튼 */}
          <button
            onClick={() => setShowTableSheet(true)}
            style={{ display: 'flex', alignItems: 'center', gap: 4, padding: '6px 10px', background: '#F3F4F6', borderRadius: 8, border: 'none', cursor: 'pointer', flex: 1, maxWidth: 200, WebkitTapHighlightColor: 'transparent' } as React.CSSProperties}
          >
            <Table2 size={14} style={{ color: '#6B7280', flexShrink: 0 }} />
            <span style={{ fontSize: 15, fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {activeTable?.name ?? '테이블'}
            </span>
            <ChevronDown size={14} style={{ color: '#9CA3AF', flexShrink: 0 }} />
          </button>

          <div style={{ flex: 1 }} />

          {/* 검색 버튼 */}
          <button onClick={() => setShowSearch(v => !v)}
            style={{ width: 36, height: 36, borderRadius: 8, display: 'flex', alignItems: 'center', justifyContent: 'center', background: showSearch ? '#EEF2FF' : 'none', border: 'none', cursor: 'pointer', color: showSearch ? '#2D7FF9' : '#6B7280', WebkitTapHighlightColor: 'transparent' } as React.CSSProperties}>
            <Search size={18} />
          </button>

          {/* 필터 */}
          <button
            onClick={() => setShowViewSheet(true)}
            style={{ width: 36, height: 36, borderRadius: 8, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'none', border: 'none', cursor: 'pointer', color: '#6B7280', WebkitTapHighlightColor: 'transparent' } as React.CSSProperties}>
            <SlidersHorizontal size={18} />
          </button>
        </div>

        {/* 검색 바 */}
        {showSearch && (
          <div style={{ padding: '0 12px 10px', display: 'flex', alignItems: 'center', gap: 8 }}>
            <div style={{ flex: 1, display: 'flex', alignItems: 'center', gap: 8, background: '#F3F4F6', borderRadius: 10, padding: '8px 12px' }}>
              <Search size={16} style={{ color: '#9CA3AF', flexShrink: 0 }} />
              <input
                autoFocus
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                placeholder="검색..."
                style={{ flex: 1, background: 'none', border: 'none', outline: 'none', fontSize: 15, color: '#111827' }}
              />
              {searchQuery && (
                <button onClick={() => setSearchQuery('')} style={{ background: 'none', border: 'none', cursor: 'pointer', display: 'flex', color: '#9CA3AF' }}>
                  <X size={16} />
                </button>
              )}
            </div>
          </div>
        )}

        {/* 뷰 탭 */}
        <div style={{ display: 'flex', gap: 0, overflowX: 'auto', padding: '0 12px', borderTop: '1px solid #F3F4F6' }}>
          {tableViews.map(v => (
            <button key={v.id}
              onClick={() => setActiveView(v.id)}
              style={{
                display: 'flex', alignItems: 'center', gap: 5,
                padding: '10px 12px', background: 'none', border: 'none',
                borderBottom: v.id === activeView?.id ? '2px solid #2D7FF9' : '2px solid transparent',
                cursor: 'pointer', color: v.id === activeView?.id ? '#2D7FF9' : '#9CA3AF',
                fontSize: 13, fontWeight: v.id === activeView?.id ? 600 : 400,
                whiteSpace: 'nowrap', WebkitTapHighlightColor: 'transparent',
              } as React.CSSProperties}
            >
              {VIEW_ICONS[v.type]} {v.name}
            </button>
          ))}
        </div>
      </div>

      {/* 뷰 콘텐츠 */}
      {activeView?.type === 'grid' || !activeView ? (
        <MobileGrid
          fields={tableFields}
          records={filteredRecords}
          onRowTap={openRecord}
          onAddRecord={openNewRecord}
          onDeleteRecord={id => { if (activeTable) deleteRecord(id, activeTable.id); }}
        />
      ) : activeView.type === 'kanban' ? (
        <div style={{ flex: 1, overflow: 'hidden' }}>
          <KanbanView
            fields={tableFields}
            records={filteredRecords}
            groupByFieldId={activeView.meta.groupByFieldId ?? tableFields.find(f => f.type === 'select')?.id ?? ''}
            onCardClick={openRecord}
            onAddCard={openNewRecord}
          />
        </div>
      ) : activeView.type === 'gallery' ? (
        <div style={{ flex: 1, overflow: 'hidden' }}>
          <GalleryView
            fields={tableFields}
            records={filteredRecords}
            onCardClick={openRecord}
            onAddCard={openNewRecord}
          />
        </div>
      ) : null}
    </>
  );

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100vh', background: '#F9FAFB', overflow: 'hidden' }}>

      {/* 메인 콘텐츠 */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden', position: 'relative' }}>
        {screen === 'home' || screen === 'table' ? (
          screen === 'home' ? <HomeScreen /> : <TableScreen />
        ) : null}

        {/* 레코드 편집 화면 (슬라이드 오버레이) */}
        {screen === 'record' && (
          <MobileRecord
            fields={tableFields}
            initialData={editingRecord?.data ?? {}}
            onSave={handleSaveRecord}
            onClose={() => setScreen('table')}
            isNew={isNewRecord}
          />
        )}
      </div>

      {/* 하단 탭 바 */}
      {screen !== 'record' && (
        <div style={{
          height: 56,
          borderTop: '1px solid #E5E7EB',
          background: 'white',
          display: 'flex', alignItems: 'center',
          paddingBottom: 'env(safe-area-inset-bottom, 0px)',
          flexShrink: 0,
        }}>
          {[
            { id: 'home' as Tab, icon: <Home size={22} />, label: '홈' },
            { id: 'tables' as Tab, icon: <Table2 size={22} />, label: '테이블' },
            { id: 'search' as Tab, icon: <Search size={22} />, label: '검색' },
            { id: 'settings' as Tab, icon: <Settings size={22} />, label: '설정' },
          ].map(t => (
            <button
              key={t.id}
              onClick={() => {
                setTab(t.id);
                if (t.id === 'home') setScreen('home');
                if (t.id === 'tables' && activeTable) setScreen('table');
              }}
              style={{
                flex: 1, height: '100%', display: 'flex', flexDirection: 'column',
                alignItems: 'center', justifyContent: 'center', gap: 2,
                background: 'none', border: 'none', cursor: 'pointer',
                color: tab === t.id ? '#2D7FF9' : '#9CA3AF',
                WebkitTapHighlightColor: 'transparent',
              } as React.CSSProperties}
            >
              {t.icon}
              <span style={{ fontSize: 10, fontWeight: tab === t.id ? 600 : 400 }}>{t.label}</span>
            </button>
          ))}
        </div>
      )}

      {/* 테이블 선택 바텀시트 */}
      <BottomSheet open={showTableSheet} title="테이블 선택" onClose={() => setShowTableSheet(false)}>
        {tables.filter(t => t.baseId === activeBase?.id).map(t => (
          <BSItem key={t.id} icon="📋" label={t.name} checked={t.id === activeTable?.id} onPress={() => selectTable(t)} />
        ))}
      </BottomSheet>

      {/* 뷰/옵션 바텀시트 */}
      <BottomSheet open={showViewSheet} title="뷰 및 옵션" onClose={() => setShowViewSheet(false)}>
        <div style={{ padding: '4px 20px 8px', fontSize: 12, color: '#9CA3AF', fontWeight: 600, textTransform: 'uppercase', letterSpacing: 0.5 }}>현재 뷰</div>
        {tableViews.map(v => (
          <BSItem key={v.id} icon={v.type === 'grid' ? '⊞' : v.type === 'kanban' ? '⊟' : '⊡'} label={v.name} checked={v.id === activeView?.id}
            onPress={() => { setActiveView(v.id); setShowViewSheet(false); }} />
        ))}
        <div style={{ height: 1, background: '#F0F0F0', margin: '8px 0' }} />
        <div style={{ padding: '4px 20px 8px', fontSize: 12, color: '#9CA3AF', fontWeight: 600, textTransform: 'uppercase', letterSpacing: 0.5 }}>뷰 추가</div>
        {(['grid','kanban','gallery'] as View['type'][]).map(t => (
          <BSItem key={t} icon={t === 'grid' ? '⊞' : t === 'kanban' ? '⊟' : '⊡'} label={`${VIEW_LABELS[t]} 뷰 추가`} onPress={() => addView(t)} />
        ))}
      </BottomSheet>
    </div>
  );
}
