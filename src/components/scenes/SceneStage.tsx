import type { KnowledgeSpot } from '../../content/schema';
import { PhotoDioramaScene } from './PhotoDioramaScene';

type SceneStageProps = {
  spot: KnowledgeSpot;
  picked: boolean;
  completed: boolean;
  onTargetClick: () => void;
};

export function SceneStage({ spot, picked, completed, onTargetClick }: SceneStageProps) {
  if (spot.scene.kind !== 'photo-diorama') return null;
  return <PhotoDioramaScene spot={spot} picked={picked} completed={completed} onTargetClick={onTargetClick} />;
}
