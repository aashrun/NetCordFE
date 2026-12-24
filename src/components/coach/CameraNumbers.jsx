// How the video was measured: the court, the camera and the video itself.
export default function CameraNumbers({ match }) {
  const c = match.court || {};
  const q = c.quality || {};
  const cam = c.camera || {};
  const m = match.meta || {};
  const knocks = c.camera_motion?.touched?.touched;
  const rows = [
    ['Court lines matched to', q.residual_cm != null && `${q.residual_cm} cm (95% within ${q.residual_cm_95 ?? '–'} cm)`],
    ['Lines used', q.lines_seen != null && `${q.lines_seen} of ${q.lines_total}`],
    ['Court found by', c.corners_source === 'auto' ? 'NetCord' : 'the corners you marked'],
    ['Camera height', cam.height_m != null && `${cam.height_m} m`],
    ['Behind the baseline', cam.behind_baseline_m != null && `${cam.behind_baseline_m} m`],
    ['Off the centre line', cam.lateral_offset_m != null && `${cam.lateral_offset_m} m`],
    ['Side angle', cam.side_angle_deg != null && `${cam.side_angle_deg}°`],
    ['Tilt', cam.tilt_deg != null && `${cam.tilt_deg}°`],
    ['Width of view', cam.hfov_deg != null && `${cam.hfov_deg}°`],
    ['Camera moves', c.camera_motion && (c.camera_motion.moving ? 'yes, the court was followed picture by picture'
      : knocks ? `it was knocked or turned ${knocks === 1 ? 'once' : `${knocks} times`}; the lines were moved along` : 'no')],
    ['Pictures without the court', c.view?.off_view_fraction != null && `${Math.round(c.view.off_view_fraction * 100)}% (left out)`],
    ['Video', m.width && `${m.width} × ${m.height}, ${m.fps} pictures a second`],
    ...((c.report?.pixel_size || []).map((p) => [`One pixel at the ${p.spot}`, `${p.across_cm} cm across, ${p.lengthways_cm} cm deep`])),
  ].filter(([, v]) => v);
  return (
    <dl className="grid gap-x-14 sm:grid-cols-2">
      {rows.map(([k, v]) => (
        <div key={k} className="flex justify-between gap-6 border-t border-border py-2.5 text-[15px]">
          <dt className="text-muted-foreground">{k}</dt>
          <dd className="text-right font-medium text-foreground">{v}</dd>
        </div>
      ))}
    </dl>
  );
}
