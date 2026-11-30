/**
 * Full-viewport boot overlay rendered in server HTML and hidden by default (SDD 4.10.5, 5.6.4, FR-144).
 * Only visible while `<html data-boot>` is set by `bootInitScript()`.
 */
export function BootScreen() {
  return (
    <div className="boot-screen" data-boot-screen="" aria-hidden="true">
      <div className="boot-inner">
        {/* eslint-disable-next-line @next/next/no-img-element -- pixel logo */}
        <img src="/logo.png" alt="" width={64} height={78} className="boot-logo" />
        <p className="boot-title">kibotos.dev</p>
        <div className="boot-bar">
          <span className="boot-blocks" />
        </div>
      </div>
    </div>
  );
}
