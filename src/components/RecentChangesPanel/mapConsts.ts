// in its own module: the generic map click handler imports it too
export const RECENT_CHANGES_SOURCE_ID = 'recent-changes';
export const RECENT_CHANGES_POINTS_LAYER_ID = 'recent-changes-points';
export const RECENT_CHANGES_HALO_LAYER_ID = 'recent-changes-halo';
export const RECENT_CHANGES_LAYER_IDS = [RECENT_CHANGES_POINTS_LAYER_ID];

let openPopups = 0;
export const isRecentChangePopupOpen = () => openPopups > 0;
export const markRecentChangePopupOpen = () => {
  openPopups += 1;
  // released after the click that closed it went through all map handlers
  return () => {
    setTimeout(() => {
      openPopups -= 1;
    }, 0);
  };
};
