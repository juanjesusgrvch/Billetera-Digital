import React from "react";

type Props = { children: React.ReactNode };
type State = { hasError: boolean; errorMsg: string };

export class ErrorBoundary extends React.Component<Props, State> {
  state: State = { hasError: false, errorMsg: "" };

  static getDerivedStateFromError(error: any) {
    return { hasError: true, errorMsg: error?.message || String(error) };
  }

  componentDidCatch(error: any, info: any) {
    console.error("UI crashed:", error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div style={{ padding: 20, fontFamily: "system-ui" }}>
          <h2 style={{ fontSize: 18, fontWeight: 800 }}>Se produjo un error</h2>
          <p style={{ opacity: 0.8 }}>
            Si te aparece pantalla blanca en un dispositivo, este mensaje ayuda a encontrar el problema.
          </p>
          <pre style={{ whiteSpace: "pre-wrap", background: "#f5f5f5", padding: 12, borderRadius: 8 }}>
            {this.state.errorMsg}
          </pre>
          <button onClick={() => window.location.reload()} style={{ marginTop: 12, padding: "10px 14px" }}>
            Recargar
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}
