import React from "react";
import logo from "../../images/logo.png";

const Footer = () => (
  <div className="w-full flex flex-col justify-center items-center p-4 gradient-bg-footer mt-12">
    <div className="flex flex-col justify-center items-center">
      <img src={logo} alt="logo" className="w-32 mb-2" />
      <p className="text-white text-sm text-center">
        Come join us and hear for the unexpected miracle
      </p>
      <p className="text-white text-sm text-center font-medium mt-1">
        info@Cypro2006.com
      </p>
    </div>

    <div className="sm:w-[90%] w-full h-[0.25px] bg-gray-400 mt-5" />

    <div className="sm:w-[90%] w-full flex justify-between items-center mt-3">
      <p className="text-white text-left text-xs">@Cypro2006</p>
      <p className="text-white text-right text-xs">All rights reserved</p>
    </div>
  </div>
);

export default Footer;
