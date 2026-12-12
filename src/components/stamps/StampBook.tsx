import { knowledgeSpots } from '../../content/spots';
import { themeLabels, themeOrder } from '../../content/schema';
import { Modal } from '../ui/Modal';

type StampBookProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  discoveredIds: string[];
};

export function StampBook({ open, onOpenChange, discoveredIds }: StampBookProps) {
  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      title="我的发现印章"
      description="每发现一个地球知识，就会收进一枚印章。"
      className="stamp-book-modal"
    >
      <div className="stamp-book-summary">
        <strong>{discoveredIds.length}</strong>
        <span>/ 12 枚印章</span>
        <div className="stamp-book-summary__track" aria-hidden="true">
          <span style={{ width: `${(discoveredIds.length / 12) * 100}%` }} />
        </div>
      </div>

      <div className="stamp-book-groups">
        {themeOrder.map((theme) => (
          <section key={theme} className="stamp-book-group">
            <h3>{themeLabels[theme]}</h3>
            <div className="stamp-book-grid" role="list" aria-label={`${themeLabels[theme]}印章`}>
              {knowledgeSpots
                .filter((spot) => spot.theme === theme)
                .map((spot) => {
                  const discovered = discoveredIds.includes(spot.id);
                  return (
                    <div
                      key={spot.id}
                      data-testid={`stamp-slot-${spot.id}`}
                      data-discovered={discovered}
                      role="listitem"
                      aria-label={`${spot.title}，${discovered ? '已获得' : '尚未发现'}`}
                      className={`stamp-slot ${discovered ? 'is-discovered' : ''}`}
                    >
                      <span className="stamp-slot__mark" aria-hidden="true">
                        {discovered ? spot.stamp.label.slice(0, 1) : '·'}
                      </span>
                      <span className="stamp-slot__label">{discovered ? spot.stamp.label : '还没找到'}</span>
                    </div>
                  );
                })}
            </div>
          </section>
        ))}
      </div>
    </Modal>
  );
}
