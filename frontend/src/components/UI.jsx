import { useEffect, useRef, Component } from 'react';
import { Link } from 'react-router-dom';
import { RotateCw, ArrowRight, UploadCloud, X } from 'lucide-react';
import { nextTab } from '../utils/pixel';
import { PixelAvatar } from './PixelAvatar';

export const Wordmark = () => (
  <span className="wordmark">Skill<span>Lab</span></span>
);

export const Brand = () => (
  <Link className="brand" to="/">
    <PixelAvatar size={35} />
    <Wordmark />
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
export function Title({ tag, title, mascot, children }) {
  return (
    <header className="title">
      {mascot && <PixelAvatar state={mascot} size={76} />}
      <div>
        <small>{tag}</small>
        <h1>{title}</h1>
        {children}
      </div>
    </header>
  );
}
export function Empty({ children, mascot = 'idle' }) {
  return (
    <div className="empty">
      <PixelAvatar state={mascot} size={96} />
      <div>{children}</div>
    </div>
  );
}
export function Failure({ error, retry }) {
  return error ? (
    <div role="alert" className="failure">
      <PixelAvatar size={42} />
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
      <PixelAvatar state="thinking" size={58} /> Loading…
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
export function Tabs({ labels, current, select, id = 'report', tabRef }) {
  return (
    <div className="tabs" role="tablist" aria-label="View" ref={tabRef}>
      {labels.map((label, i) => (
        <button
          key={label}
          role="tab"
          id={id + '-' + i}
          aria-controls={id + '-panel'}
          aria-selected={current === i}
          tabIndex={current === i ? 0 : -1}
          onClick={() => select(i)}
          onKeyDown={(e) => {
            const index = nextTab(i, e.key, labels.length);
            if (i === index) return;
            e.preventDefault();
            select(index);
            e.currentTarget.parentElement.children[index].focus();
          }}
        >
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
      {file ? <UploadCloud /> : <PixelAvatar state="butterfly" size={72} />}
      {file?.name || 'Choose your résumé'}
      <span>PDF · up to 5 MB</span>
      <input
        type="file"
        accept=".pdf,application/pdf"
        required={required}
        onChange={(e) => {
          const item = e.target.files[0];
          if (!item) return;
          onChange(item);
          e.target.setCustomValidity(
            item && item.type !== 'application/pdf'
              ? 'Choose a PDF.'
              : item?.size > 5242880
                ? 'Choose a PDF under 5 MB.'
                : '',
          );
        }}
      />
    </label>
  );
}
export function Confirm({ title, children, confirm, close, action, className }) {
  const ref = useRef();
  useEffect(() => {
    const dialog = ref.current;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  return (
    <dialog className={className} ref={ref} onCancel={close} aria-labelledby="confirm-title">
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
