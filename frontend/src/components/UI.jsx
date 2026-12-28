import { useEffect, useRef, useState, Component } from 'react';
import { Link } from 'react-router-dom';
import { RotateCw, ArrowRight, UploadCloud, X, Check } from 'lucide-react';
export const Nova = ({ size = 44 }) => (
  <img className="nova" src="/nova.svg" alt="" width={size} height={size} />
);
export const Brand = () => (
  <Link className="brand" to="/">
    <Nova size={35} />
    Nexus <span>AI</span>
  </Link>
);
export const Button = ({ to, secondary, className = '', ...props }) => {
  const Tag = to ? Link : 'button';
  return (
    <Tag
      {...(to ? { to } : {})}
      className={'btn ' + (secondary ? 'secondary ' : '') + className}
      {...props}
    />
  );
};
export function Title({ tag, title, children }) {
  return (
    <header className="title">
      <small>{tag}</small>
      <h1>{title}</h1>
      {children}
    </header>
  );
}
export function Empty({ children }) {
  return (
    <div className="empty">
      <Nova size={54} />
      <div>{children}</div>
    </div>
  );
}
export function Failure({ error, retry }) {
  return error ? (
    <div role="alert" className="failure">
      {error}
      {retry && (
        <Button type="button" secondary onClick={retry}>
          <RotateCw />
          Retry
        </Button>
      )}
    </div>
  ) : null;
}
export function Loading() {
  return (
    <div className="loading" role="status">
      <Nova /> Loading…
      <i />
      <i />
      <i />
    </div>
  );
}
export function Resource({ state, children }) {
  return state.error ? <Failure {...state} /> : state.data ? children(state.data) : <Loading />;
}
export function Bar({ label, value, max = 100 }) {
  return (
    <div className="bar">
      <div className="spread">
        {label}
        <b>
          {value}/{max}
        </b>
      </div>
      <progress aria-label={label} value={value} max={max} />
    </div>
  );
}
export function Panel({ title, children }) {
  return (
    <section className="panel">
      {title && <h2>{title}</h2>}
      {children}
    </section>
  );
}
export function Tabs({ labels, current, select }) {
  return (
    <div className="tabs" role="group" aria-label="View">
      {labels.map((label, i) => (
        <button key={label} aria-pressed={current === i} onClick={() => select(i)}>
          {label}
        </button>
      ))}
    </div>
  );
}
export function Field({ label, as: Tag = 'input', ...props }) {
  return (
    <label>
      {label}
      <Tag {...props} />
    </label>
  );
}
export function Upload({ file, onChange, required = true }) {
  return (
    <label className="upload">
      <UploadCloud />
      {file?.name || 'Choose your résumé'}
      <span>PDF · up to 5 MB</span>
      <input
        type="file"
        accept=".pdf,application/pdf"
        required={required}
        onChange={(e) => {
          const item = e.target.files[0];
          onChange(item);
          e.target.setCustomValidity(item?.size > 5242880 ? 'Choose a PDF under 5 MB.' : '');
        }}
      />
    </label>
  );
}
export function Confirm({ title, children, confirm, close, action }) {
  const ref = useRef();
  useEffect(() => {
    const dialog = ref.current;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  return (
    <dialog ref={ref} onCancel={close} aria-labelledby="confirm-title">
      <h2 id="confirm-title">{title}</h2>
      <p>{children}</p>
      <div className="row">
        <Button secondary onClick={close}>
          <X />
          Cancel
        </Button>
        <Button onClick={confirm}>
          {action}
          <ArrowRight />
        </Button>
      </div>
    </dialog>
  );
}
export function Toast({ children }) {
  const [open, set] = useState(true);
  useEffect(() => {
    const t = setTimeout(() => set(false), 4200);
    return () => clearTimeout(t);
  }, []);
  return open ? (
    <div role="status" className="toast">
      <Check />
      {children}
    </div>
  ) : null;
}
export class Boundary extends Component {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? (
      <Failure error="This view could not load." retry={() => window.location.reload()} />
    ) : (
      this.props.children
    );
  }
}
