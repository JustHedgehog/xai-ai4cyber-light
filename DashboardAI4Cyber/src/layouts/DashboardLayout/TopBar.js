import React, { useState } from "react";
import { Link as RouterLink, Router, useLocation } from "react-router-dom";
import clsx from "clsx";
import PropTypes from "prop-types";
import {
  AppBar,
  Toolbar,
  Tab,
  Tabs,
  Grid,
  makeStyles,
} from "@material-ui/core";
import Logo from '../../components/Logo'
import { textAlign } from "@mui/system";

const useStyles = makeStyles(() => ({
  root: {
    backgroundImage: 'linear-gradient(to bottom,#2EA3F2 40%,#df2c68)',
    // backgroundImage: 'radial-gradient(ellipse at bottom,#2EA3F2 0%,#df2c68 10%, rgba(255,0,0,0) 60%, #2EA3F2 100%)',
    
  },
  logo: {background: 'white'},

  content: {
    paddingTop: "115px",
  },
  secondaryBar: {
    marginTop: 0,
  },
  avatar: {
    width: 60,
    height: 60,
  },
}));

const TopBar = ({ className, onMobileNavOpen, ...rest }) => {
  const classes = useStyles();
  const [tabValue, setTabValue] = useState(sessionStorage.getItem("tabValue") === null ? 0 : parseInt(sessionStorage.getItem("tabValue")))

  const handleChangeTabsValue = (event,newValue) => {
      setTabValue(newValue)
      sessionStorage.setItem("tabValue", newValue)
  }


  return (
    <React.Fragment>
      <AppBar className={clsx(classes.root)} elevation={0} {...rest}>
        <Toolbar className={clsx(classes.logo)}>
          <Grid container alignItems="center" spacing={1}>
            <Grid item xs >
              <Logo/>
            </Grid>
            <Grid item> <img src={"/static/itti.png"}  height={60}/></Grid>

          </Grid>
        </Toolbar>
      </AppBar>
        <Tabs style={{paddingTop:"100px"}} TabIndicatorProps={{
          style:{
            backgroundColor: "#df2c68"
          }
        }} value={tabValue} onChange={handleChangeTabsValue} textColor="inherit" orientation="vertical">
            <Tab
              textColor="inherit"
              component={RouterLink}
              to="/app/dashboard"
              label="Local Explainers"
            />
            <Tab
              textColor="inherit"
              component={RouterLink}
              to="/app/analysis"
              label="Previous Analyses"
            />
            <Tab 
              textColor="inherit" 
              label="Manage Models" 
              component={RouterLink} 
              to="/app/model"
            />
            <Tab 
              textColor="inherit" 
              label="Manage Explainers"
              component={RouterLink}
              to="/app/explainer"
            />
        </Tabs>
    </React.Fragment>
  );
};

TopBar.propTypes = {
  className: PropTypes.string,
  onMobileNavOpen: PropTypes.func,
};

export default TopBar;
