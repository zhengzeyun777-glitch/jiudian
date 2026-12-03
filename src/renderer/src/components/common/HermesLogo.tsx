import icon from "../../../../../boxu/assets/mark.svg";
import { brand } from "../../../../../boxu/brand";

function HermesLogo({ size = 32 }: { size?: number }): React.JSX.Element {
  return (
    <img
      src={icon}
      width={size}
      height={size}
      className="boxu-mark"
      alt={brand.productName}
    />
  );
}

export default HermesLogo;
