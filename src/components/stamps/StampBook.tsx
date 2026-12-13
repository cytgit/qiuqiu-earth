import { knowledgeSpots } from '../../content/spots';
import { Modal } from '../ui/Modal';

type StampBookProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  discoveredIds: string[];
};

export function StampBook({ open, onOpenChange, discoveredIds }: StampBookProps) {
  const total = knowledgeSpots.length;
  const discoveredCount = knowledgeSpots.filter((spot) => discoveredIds.includes(spot.id)).length;
  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      title="我的发现印章"
      description="每发现一个地球知识，就会收进一枚印章。"
      className="stamp-book-modal"
    >
      <div className="stamp-book-summary">
        <strong>{discoveredCount}</strong>
        <span>/ {total} 枚印章</span>
        <div className="stamp-book-summary__track" aria-hidden="true">
          <span style={{ width: `${(discoveredCount / total) * 100}%` }} />
        </div>
      </div>

      <div className="stamp-book-grid stamp-book-grid--single" role="list" aria-label="发现印章">
        {knowledgeSpots.map((spot) => {
          const discovered = discoveredIds.includes(spot.id);
          return (
            <div
              key={spot.id}
              data-testid={`stamp-slot-${spot.id}`}
              data-discovered={discovered}
              role="listitem"
              aria-label={`${spot.title}，${discovered ? '已获得' : '尚未发现'}`}
              className={`stamp-slot ${discovered ? 'is-discovered' : ''}`.trim()}
            >
              <span className="stamp-slot__mark" aria-hidden="true">
                {discovered ? spot.stamp.label.slice(0, 1) : '·'}
              </span>
              <span className="stamp-slot__label">{discovered ? spot.stamp.label : '还没找到'}</span>
            </div>
          );
        })}
      </div>
    </Modal>
  );
}
