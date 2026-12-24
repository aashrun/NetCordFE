// From the floor of the court to the picture: where any point of the court lies once its four corners are known.
import { COURT_L, COURT_W } from '../components/court/CourtLines.jsx';

// The outside corners in metres: far left, far right, near right, near left.
export const MODEL_CORNERS = [[0, 0], [COURT_W, 0], [COURT_W, COURT_L], [0, COURT_L]];

// Homography from 4 model corners -> 4 image points (normalized), via DLT.
export function solveHomography(dst) {
  const src = MODEL_CORNERS;
  const A = [];
  const b = [];
  for (let i = 0; i < 4; i++) {
    const [X, Y] = src[i];
    const [x, y] = dst[i];
    A.push([X, Y, 1, 0, 0, 0, -x * X, -x * Y]);
    b.push(x);
    A.push([0, 0, 0, X, Y, 1, -y * X, -y * Y]);
    b.push(y);
  }
  // Solve 8x8 A h = b by Gaussian elimination.
  const n = 8;
  const M = A.map((row, i) => [...row, b[i]]);
  for (let col = 0; col < n; col++) {
    let piv = col;
    for (let r = col + 1; r < n; r++) if (Math.abs(M[r][col]) > Math.abs(M[piv][col])) piv = r;
    if (Math.abs(M[piv][col]) < 1e-9) return null;
    [M[col], M[piv]] = [M[piv], M[col]];
    for (let r = 0; r < n; r++) {
      if (r === col) continue;
      const f = M[r][col] / M[col][col];
      for (let c = col; c <= n; c++) M[r][c] -= f * M[col][c];
    }
  }
  const H = [];
  for (let i = 0; i < n; i++) H.push(M[i][n] / M[i][i]);
  return [H[0], H[1], H[2], H[3], H[4], H[5], H[6], H[7], 1];
}

export function projectPoint(H, X, Y) {
  const w = H[6] * X + H[7] * Y + H[8];
  return [(H[0] * X + H[1] * Y + H[2]) / w, (H[3] * X + H[4] * Y + H[5]) / w];
}
