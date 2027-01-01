import "../css/chip.css";

// カテゴリと注目度の小さなラベル。キュレートニュースと新着ニュースで共通
export const Chips = ({ page }) => {
  return (
    <>
      {page.categoriesStr && (
        <span className="chip">{page.categoriesStr}</span>
      )}
      {page.isInfluential && (
        <span className="chip chip--influential">Highly Influential</span>
      )}
    </>
  );
};
